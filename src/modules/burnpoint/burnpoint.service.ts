import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateBurnpointDto } from './dto/create-burnpoint.dto';
import { UpdateBurnpointDto } from './dto/update-burnpoint.dto';
import { ItemPointRepository } from './repositories/item-point.repository';
import { In, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { ItemRepository } from '../items/repositories/item.repository';
import { Item } from './interfaces/item.interface';
import { CustomerRepository } from '../customers/repositories/customer.repository';

@Injectable()
export class BurnpointService {
  constructor(
    private itempointRepository: ItemPointRepository,
    private itemRepository: ItemRepository,
    private customerRepository: CustomerRepository
  ) {}
  create(createBurnpointDto: CreateBurnpointDto) {
    return 'This action adds a new burnpoint';
  }

  async findProductByWarehouseCode(warehouseCode: string) {
    const date = new Date();
    const result = await this.itempointRepository.find({
      warehouse_code: warehouseCode,
      start_date: LessThanOrEqual(date),
      end_date: MoreThanOrEqual(date),
    });
    const barcode = result.map((item) => item.barcode);
    const productData = await this.itemRepository.find({
      where: { iprod: In(barcode) },
      relations: ['unit'],
    });
    const pointMap = new Map(result.map((item) => [item.barcode, item.item_point]));
    const mappedData = productData.map((item) => {
      return {
        barcode: item.iprod,
        name: item.idesc,
        uom: item.unit.untdesc,
        price: item.ipunit3,
        point: Number(pointMap.get(item.iprod)) ?? null,
      };
    });
    return mappedData;
  }
  async updatePointCustomer(items: Item[], customer: string) {
    let totalPoint = 0;
    const customerData = await this.customerRepository.findOne({
      cstcode: customer,
    });
    if (!customer) {
      throw new NotFoundException('customer not found');
    }
    for (const item of items) {
      totalPoint += item.point;
    }
    console.log(customerData.score_aval);
    customerData.score_aval -= totalPoint;
    console.log(customerData.score_aval);
    await this.customerRepository.save(customerData);
    return { message: 'Customer points updated', score_aval: customerData.score_aval };
  }
  async findCustomerPoint(customer: string) {
    const customerData = await this.customerRepository.findOne({
      cstcode: customer,
    });
    return {
      point: +customerData.score_aval,
    };
  }

  update(id: number, updateBurnpointDto: UpdateBurnpointDto) {
    return `This action updates a #${id} burnpoint`;
  }

  remove(id: number) {
    return `This action removes a #${id} burnpoint`;
  }
}
