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
    const whs = await this.posConn.query(
      `
      SELECT wmwhs as code ,
        wmdesc as name
      FROM warehouse
      WHERE wmwhs = ?`,
      [user.uwhs]
    );
    const warehouse = whs.length > 0 ? whs[0] : null;
    if (!warehouse) {
      throw new Error('Warehouse not found');
    }
    if (user) {
      const ln = await this.loginMobileRepository.findOne({
        uname: uname,
        last_login: date,
        pos_no: pos_no,
      });
      if (ln) {
        return {
          warehouse_code: warehouse.code,
          warehouse_name: warehouse ? warehouse['name'] : '',
          username: user.uname,
          pos_no: ln.pos_no,
          date: ln.last_login.toString().split(' ')[0],
        };
      } else {
        const seq = await this.loginMobileRepository.query(
          `SELECT * FROM ln_mb WHERE uname = ? AND last_login = ? AND uwhs = ? ORDER BY pos_no ASC`,
          [uname, date, warehouse.code]
        );
        if (!seq || seq.length === 0) {
          const newLogin = this.loginMobileRepository.create({
            uname: uname,
            last_login: date,
            uwhs: warehouse.code,
            pos_no: pos_no ? pos_no : '5',
          });
          await this.loginMobileRepository.save(newLogin);
          return {
            warehouse_code: warehouse.code,
            warehouse_name: warehouse.name,
            username: user.uname,
            pos_no: pos_no ? pos_no : '5',
            date,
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
            return 'max pos no';
          }

          const newLogin = this.loginMobileRepository.create({
            uname,
            last_login: date,
            uwhs: warehouse.code,
            pos_no: assignedPos,
          });
          await this.loginMobileRepository.save(newLogin);

          return {
            warehouse_code: warehouse.code,
            warehouse_name: warehouse.name,
            username: user.uname,
            pos_no: assignedPos,
            date,
          };
        }
      }
    }
  }
}
