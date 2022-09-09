import { Injectable } from '@nestjs/common';
import { Connection } from 'typeorm';

@Injectable()
export class AdminService {
  constructor(private readonly posConn: Connection) {}

  async addProductToProMember(barcode: string) {
    const sql = `
      INSERT INTO
    `;
    this.posConn.query('');
  }

  // ex. 1110008990
  async hasInBranchStoreByProduct(barcode: string) {
    const sql = `
      SELECT memwhs as branch_store
      FROM item_mem im
      WHERE im.memprod = ?
    `;
    await this.posConn.query(sql, [barcode]);
  }
}
