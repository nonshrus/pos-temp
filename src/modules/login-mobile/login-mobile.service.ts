import { Injectable, Logger } from '@nestjs/common';
import { UserXunRepository } from '../users/repositories/user-xun.repository';
import { LoginMobileRepository } from './repositories/login-mobile.repository';
import { Connection } from 'typeorm';
import e from 'express';

@Injectable()
export class LoginMobileService {
  private logger = new Logger(LoginMobileService.name);

  constructor(
    private readonly posConn: Connection,
    private userXunRepository: UserXunRepository,
    private loginMobileRepository: LoginMobileRepository
  ) {}

  async checkLoginMobile(uname: string, upword: string, date: string, pos_no: string) {
    const user = await this.userXunRepository.findOne({
      uname: uname,
      upword: upword,
      uactive: 'Y',
    });
    if (!user) {
      return { status: 401, message: 'Invalid credentials' };
    }
    const currDate = new Date().toISOString().split('T')[0];
    if (date !== currDate) {
      return { status: 400, message: 'Date mismatch' };
    }
    const whs = await this.posConn.query(
      `
      SELECT wmwhs as code ,
        wmdesc as name
      FROM warehouse
      WHERE wmwhs = ?`,
      [user.uwhs]
    );
    const dateSplit = date.split('-');
    const yyyy = dateSplit[0];
    const mm = dateSplit[1];
    const dd = dateSplit[2];

    const warehouse = whs.length > 0 ? whs[0] : null;
    if (!warehouse) {
      return {
        status: 404,
        message: 'Warehouse not found',
      };
    }
    if (user) {
      const ln = await this.loginMobileRepository.findOne({
        uname: uname,
        last_login: date,
        pos_no: pos_no,
      });
      if (ln) {
        return {
          data: {
            warehouse_code: warehouse.code,
            warehouse_name: warehouse ? warehouse['name'] : '',
            username: user.uname,
            pos_id: ln.pos_id,
            pos_no: ln.pos_no,
            date: ln.last_login.toString().split(' ')[0],
          },
        };
      } else {
        const seq = await this.loginMobileRepository.query(
          `SELECT * FROM ln_mb WHERE uname = ? AND last_login = ? AND uwhs = ? ORDER BY pos_no ASC`,
          [uname, date, warehouse.code]
        );
        const posMain = await this.posConn.query(
          `
          SELECT * FROM whsdd_ccfh WHERE ccfhwhs = ? AND ccfhyyyy = ? AND ccfhmm = ? AND ccfhdd = ? AND ccfhuid = ?`,
          [user.uwhs, yyyy, mm, dd, user.uname]
        );
        if (posMain.length === 0) {
          return {
            status: 400,
            message: 'no cashier data',
          };
        }
        const posMainId = posMain.length > 0 ? posMain[0].ccfhcashno.slice(0, 1) : null;
        if (!seq || seq.length === 0) {
          const newLogin = this.loginMobileRepository.create({
            uname: uname,
            last_login: date,
            uwhs: warehouse.code,
            pos_no: pos_no ? pos_no : '5',
            pos_id: posMainId,
          });
          await this.loginMobileRepository.save(newLogin);
          return {
            data: {
              warehouse_code: warehouse.code,
              warehouse_name: warehouse.name,
              username: user.uname,
              pos_no: pos_no ? pos_no : '5',
              pos_id: posMainId,
              date,
            },
          };
        } else {
          const used = new Set(seq.map((s) => parseInt(s.pos_no, 10)));
          let assignedPos = null;

          for (let i = 5; i <= 9; i++) {
            if (!used.has(i)) {
              assignedPos = i.toString();
              break;
            }
          }

          if (!assignedPos) {
            return { status: 400, message: 'max pos no' };
          }

          const newLogin = this.loginMobileRepository.create({
            uname,
            last_login: date,
            uwhs: warehouse.code,
            pos_no: assignedPos,
            pos_id: posMainId,
          });
          await this.loginMobileRepository.save(newLogin);

          return {
            data: {
              warehouse_code: warehouse.code,
              warehouse_name: warehouse.name,
              username: user.uname,
              pos_no: assignedPos,
              pos_id: posMainId,
              date,
            },
          };
        }
      }
    }
  }
}
