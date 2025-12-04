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
    // 1. ใช้ Parameterized Query (PreparedStatement) เพื่อความปลอดภัยและประสิทธิภาพ
    //    โดยใช้ '?' แทนค่าตัวแปร
    const sql = `
        SELECT 
            ibh.hwmwhs as warehouse,
            ibh.hseqno as seq,
            ibh.hproname AS pro_name,
            ibh.hprounitpset as total_sets,
            
            -- รวมรายการสินค้า (Items) ในรูปแบบ JSON String
            GROUP_CONCAT(
                JSON_OBJECT('barcode', ibd_main.bbarcode, 'name', item.idesc)
                SEPARATOR '|' 
            ) AS items_json,

            -- รวมข้อมูลราคาแบบ Step ในรูปแบบ JSON String
            -- ใช้ DISTINCT เพื่อป้องกันการซ้ำซ้อนเนื่องจากการ JOIN กับ ibd_main
            GROUP_CONCAT(
                DISTINCT JSON_OBJECT(
                    'form_set', hs.hsfrqty, 
                    'to_set', hs.hstoqty, 
                    'price_set', hs.hsprice
                )
                ORDER BY hs.hsprice DESC 
                SEPARATOR '|' 
            ) AS step_price_json

        FROM 
            item_buff_header AS ibh

        -- INNER JOIN กับ Subquery ที่ใช้ Index เพื่อกรองชุดโปรโมชั่น (hwmwhs, hseqno) ที่เกี่ยวข้องกับ barcode
        INNER JOIN (
            SELECT DISTINCT bwmwhs, bseqno 
            FROM item_buff_detail 
            WHERE bwmwhs = ? AND bbarcode = ?
        ) AS filter_set
            ON filter_set.bwmwhs = ibh.hwmwhs
            AND filter_set.bseqno = ibh.hseqno

        -- LEFT JOIN กับ item_buff_detail อีกครั้ง (ibd_main) เพื่อดึงรายการสินค้าทั้งหมดในชุดโปรโมชั่นนั้นๆ
        LEFT JOIN 
            item_buff_detail AS ibd_main
            ON ibd_main.bwmwhs = ibh.hwmwhs
            AND ibd_main.bseqno = ibh.hseqno
        
        -- LEFT JOIN กับ item_buff_header_step เพื่อดึงข้อมูลราคา step price
        LEFT JOIN 
            item_buff_header_step AS hs 
            ON hs.hswmwhs = ibh.hwmwhs 
            AND hs.hsseqno = ibh.hseqno 
        
        -- LEFT JOIN เพื่อดึงชื่อสินค้าของรายการสินค้าทั้งหมด
        LEFT JOIN 
            item_barcode as ib on ib.barcode = ibd_main.bbarcode AND ib.baractive = 'Y'
        LEFT JOIN 
            item on item.iprod = ib.parcode

        WHERE 
            ibh.hwmwhs = ?
        
        -- Grouping ตาม Header เพื่อรวมรายการสินค้าและราคา Step ของโปรโมชั่นเดียวกัน
        GROUP BY 
            ibh.hwmwhs, ibh.hseqno, ibh.hproname, ibh.hprounitpset
    `;

    // 2. ส่งค่าตัวแปรในรูปแบบ Array ตามลำดับของ '?' ใน Query
    const params = [warehouse_code, barcode, warehouse_code];

    const res = (await this.posConn.query(sql, params)) as {
      warehouse: string;
      seq: string;
      pro_name: string;
      total_sets: string;
      items_json: string;
      step_price_json: string;
    }[];

    // 3. ประมวลผลผลลัพธ์: แยก string JSON กลับมาเป็น Array และจัดรูปแบบ
    const resultArray = res.map((curr) => {
      // แยก items_json กลับมาเป็น Array
      const items = curr.items_json
        ? curr.items_json.split('|').map((itemStr) => {
            try {
              return JSON.parse(itemStr);
            } catch {
              return { barcode: '', name: 'Error' }; // Handle malformed JSON if necessary
            }
          })
        : [];

      // แยก step_price_json กลับมาเป็น Array
      const stepPrice = curr.step_price_json
        ? curr.step_price_json.split('|').map((priceStr) => {
            try {
              return JSON.parse(priceStr);
            } catch {
              return { form_set: 0, to_set: 0, price_set: '0.00' };
            }
          })
        : [];

      return {
        warehouse: curr.warehouse || '',
        seq: curr.seq || '',
        pro_name: curr.pro_name || '',
        total_sets: curr.total_sets || '0.00',
        step_price: stepPrice as Array<{ form_set: number; to_set: number; price_set: string }>,
        items: items as Array<{ barcode: string; name: string }>,
      };
    });

    return resultArray;
  }
}
