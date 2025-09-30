import { Injectable, Logger } from '@nestjs/common';
import { getDateTimeTZAsiaBangkok, getDateTZAsiaBangkok } from 'src/utils/date';
import { ItemsService } from '../items/items.service';
import { ProductsService } from '../products/products.service';
import { PromotionDateRepository } from './repositories/promotion-date.repository';
import { PromotionRateRepository } from './repositories/promotion-rate.repository';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Connection } from 'typeorm';

@Injectable()
export class PromotionsService {
  private logger = new Logger(PromotionsService.name);
  private saleUrl: string;
  constructor(
    private promotionRateRepository: PromotionRateRepository,
    private promotionDateRepository: PromotionDateRepository,
    private itemsService: ItemsService,
    private productsService: ProductsService,
    private httpService: HttpService,
    private configService: ConfigService,
    private readonly posConn: Connection
  ) {
    this.saleUrl = configService.get('SALE_SERVICE_URL');
  }

  async searchOnePromotionWithBarcode(barcode: string) {
    return this.itemsService.getOneItem(barcode);
  }

  async getItemByBarcode(barcode: string) {
    const currentItem = await this.itemsService.getItemByBarcode(barcode);
    if (currentItem) {
      const { item, barcode, parcode } = currentItem;
      return { barcode, parcode, ...item };
    }
    return null;
  }

  async getAllDiscount(barcode: string, warehouseCode: string) {
    return this.itemsService.getAllDiscountByPromotion(barcode, warehouseCode);
  }

  async getAllSet(warehouseCode: string, setId?: string, barcode?: string) {
    return this.itemsService.getAllSetByPromotion(warehouseCode, setId, barcode);
  }

  async getAllExchangeByPromotion(warehouseCode: string, barcode?: string) {
    return this.itemsService.getAllExchangeByPromotion(warehouseCode, barcode);
  }

  async getAllDiscountOnlyMemberByPromotion(warehouseCode: string, barcode?: string) {
    return this.productsService.getPriceDiscountOnlyMember(warehouseCode, barcode);
  }

  async getParcodeByBarcode(
    barcode: string
    // option: BaseOptionParam = { take: 10 },
  ): Promise<any> {
    // this.logger.log('get parcode item by barcode ' + barcode);
    const item = await this.productsService.getParcodeByBarcode(barcode);
    let useBarcode = barcode;
    if (item) {
      useBarcode = item.parcode;
    }
    return useBarcode;
  }

  async getAllUnitByBarcode(barcode?: string) {
    const parcode = await this.getParcodeByBarcode(barcode);
    return this.productsService.getAllUnitByBarcode(parcode);
  }

  async getAllExchangeRateByPromotion(warehouseCode: string) {
    return this.promotionRateRepository
      .createQueryBuilder('item')
      .where('item.prwhs = :prwhs', { prwhs: warehouseCode })
      .getMany();
  }

  async getDatePromotionInWarehouse(warehouseCode: string) {
    return this.promotionDateRepository
      .createQueryBuilder('item')
      .where('item.pdwhs = :pdwhs', { pdwhs: warehouseCode })
      .andWhere('DATE(item.pdfdate) <= DATE(:datenow)', {
        datenow: getDateTimeTZAsiaBangkok(),
      })
      .andWhere('DATE(item.pdtdate) >= DATE(:datenow)', {
        datenow: getDateTimeTZAsiaBangkok(),
      })
      .andWhere('TIME(item.pdftime) <= TIME(:datenow)', {
        datenow: getDateTimeTZAsiaBangkok(),
      })
      .andWhere('TIME(item.pdttime) >= TIME(:datenow)', {
        datenow: getDateTimeTZAsiaBangkok(),
      })
      .getOne();
  }

  async getConfigPromotion(warehouseCode: string) {
    return this.promotionDateRepository
      .createQueryBuilder('item')
      .where('item.pdwhs = :pdwhs', { pdwhs: warehouseCode })
      .getOne();
  }
  async getPromotionItems(warehouseCode: string) {
    const promotionItems = await this.httpService.axiosRef.get(
      `${this.saleUrl}/v1/sales/items/promotion`,
      { params: { warehouse_code: warehouseCode } }
    );
    const sql = `
    SELECT      
      item_discount.idprod as parcode,     
      item.ipunit3 as price,
      item_discount.idprice as promotionPrice
      FROM
      item
      LEFT JOIN item_discount ON item_discount.idprod = item.iprod
    WHERE
      item_discount.idwhs = ? and idseq = '01'
    `;
    const idwhs = warehouseCode;
    const idseq = '01';
    const productDiscounts = await this.posConn.query(sql, [idwhs, idseq]);
    const discountsMap = productDiscounts.reduce((map, discount) => {
      map[discount.parcode] = discount;
      return map;
    }, {});

    const result = promotionItems.data
      .map((item) => {
        const discount = discountsMap[item.parcode];
        if (discount && discount.price !== discount.promotionPrice) {
          return {
            parcode: item.parcode,
            name: item.name,
            price: discount.price,
            promotionPrice: discount.promotionPrice,
          };
        }
        return null;
      })
      .filter(Boolean);

    return { data: result };
  }
  async getItemTopByBranch(warehouseCode: string) {
    const promotionItems = await this.httpService.axiosRef.get(
      `${this.saleUrl}/v1/sales/items/top/${warehouseCode}`
    );
    return { data: promotionItems.data };
  }

  async getItemsBuffet(barcode: string, warehouse_code: string) {
    const res = (await this.posConn.query(`
      SELECT 
        ibh.hwmwhs as warehouse,
        ibd.bbarcode as barcode,
        item.idesc as idesc,
        ibd.bseqno as seq,
        ibh.hproname AS pro_name,
        ibh.hprounitpset as total_sets
        FROM item_buff_detail as ibd
        LEFT JOIN item_buff_header as ibh on ibh.hwmwhs = ibd.bwmwhs AND ibh.hseqno = ibd.bseqno
        LEFT JOIN item_barcode as ib on ib.barcode = ibd.bbarcode AND ib.baractive = 'Y'
        LEFT JOIN item on item.iprod = ib.parcode
        WHERE ibd.bwmwhs = '${warehouse_code}'
        AND (ibh.hwmwhs, ibh.hseqno) IN (
              SELECT bwmwhs, bseqno
              FROM item_buff_detail
              WHERE bwmwhs = '${warehouse_code}' AND bbarcode = '${barcode}'
            )
      `)) as {
      warehouse: string;
      barcode: string;
      idesc: string;
      seq: string;
      pro_name: string;
      total_sets: string;
    }[];

    const grouped: Record<
      string,
      {
        warehouse: string;
        seq: string;
        pro_name: string;
        total_sets: string;
        step_price: Array<{ form_set: number; to_set: number; price_set: string }>;
        items: Array<{ barcode: string; name: string }>;
      }
    > = {};

    for (const curr of res) {
      const key = `${curr.warehouse}-${curr.seq}`;
      if (!grouped[key]) {
        const stepPrice = await this.posConn.query(
          `SELECT hsfrqty AS form_set, hstoqty AS to_set, hsprice AS price_set 
            FROM item_buff_header_step 
            WHERE hswmwhs = ? AND hsseqno = ? 
            ORDER BY hsprice DESC`,
          [curr.warehouse, curr.seq]
        );
        grouped[key] = {
          warehouse: curr.warehouse || '',
          seq: curr.seq || '',
          pro_name: curr.pro_name || '',
          total_sets: curr.total_sets || '0.00',
          step_price: stepPrice,
          items: [],
        };
      }
      grouped[key].items.push({ barcode: curr.barcode, name: curr.idesc });
    }

    const resultArray = Object.values(grouped);

    return resultArray;
  }
}
