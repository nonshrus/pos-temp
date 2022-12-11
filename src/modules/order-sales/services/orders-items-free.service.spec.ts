import { Test } from '@nestjs/testing';
import { ProductsService } from '../../products/products.service';
import { CreateSaleOrderItemDto, UpdateOrderItemDto } from '../dto';
import { OrderItemRepository } from '../repositories/order-item.repository';
import { OrdersItemsFreeService } from './orders-items-free.service';

describe('OrdersItemsFreeService', () => {
  let ordersItemsFreeService: OrdersItemsFreeService;
  let productsService: ProductsService;
  let orderItemRepository: OrderItemRepository;

  let mockOrderItemRepository = jest.fn(() => {
    return {
      findOne: jest.fn(),
    };
  });

  let mockProductsService = {
    getProductWithListBarcodeOnlyActive: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        OrdersItemsFreeService,
        {
          provide: ProductsService,
          useValue: mockProductsService,
        },
        {
          provide: OrderItemRepository,
          useValue: mockOrderItemRepository,
        },
      ],
    }).compile();

    ordersItemsFreeService = moduleRef.get<OrdersItemsFreeService>(OrdersItemsFreeService);
    // myposConnection = moduleRef.get<Connection>(getConnectionToken());
    // orderRepository = moduleRef.get<BlHeaderEntity>(getRepositoryToken(BlHeaderEntity));
  });

  describe('createItems', () => {
    it('should return ', async () => {
      const result =
        '00020101021229370016A000000677010111011300668123456785802TH530376454044.2263045D49';
      const resultFindOne = {
        sonetamt: '4.22',
      };
      // jest.spyOn(promptpayService, 'generateQrCode').mockImplementation(() => result);
      // mockMyposConnection.manager.findOne.mockResolvedValue(resultFindOne);
      mockProductsService.getProductWithListBarcodeOnlyActive.mockResolvedValue([
        {
          barcode: '0500700050',
          parcode: '0500700050',
          idesc: 'สินค้า',
          ipunit3: '25.00',
          iacst: '14.50',
          untcode: '14',
          brncode: '00',
          igrcode: '00',
          iactive: 'Y',
          istatus: 'Y',
          untconv: '1',
        },
      ]);
      const order = {};
      const orderItems = [{}];
      const newItem = {
        sono: 'BL9914-221211-0003',
        iprod: '8880003336',
        soserlno: '001',
        soqty: '1.00',
        sopricunit: '25.00',
        sopricdisc: '0.00',
        solineamt: '25.00',
        socstunit: '13.42',
        untcode: '001',
        untconv: '1.00',
        qty: '1.00',
        soretflag: 'N',
        retqty: '0.00',
        solinetype: 'N',
        soinserttime: '16:02:49',
        socanceltime: '00:00:00',
        bldstatus: 'N',
        bld_link: 'U',
      };
      const orderItemDto: CreateSaleOrderItemDto = {
        barcode: '8880003336',
        line_type: 'Z',
        price_discount: '0.00',
        sale_qty: '12',
        items: ['0500700050'],
        unit_conversion: 1,
      };
      const itemFrees = [
        {
          warehouse: '991',
          sale_sku: '8880003336',
          free_sku: '0500700050',
          sale_qty: 12,
          free_qty: 1,
        },
      ];
      const itemCreated = await ordersItemsFreeService.createItems(
        order,
        orderItems,
        newItem,
        orderItemDto,
        itemFrees
      );
      console.log(itemCreated);
      expect(itemCreated[0]).toMatchObject({
        soserlno: '001',
        soqty: '1.00',
        sopricunit: '25.00',
        sopricdisc: '0.00',
        solineamt: '25.00',
      });
      expect(itemCreated[1]).toMatchObject({
        soserlno: '002',
        soqty: '1',
        sopricunit: '25',
        sopricdisc: '25',
        solineamt: '25.00',
      });
    });
  });

  describe('updateItem', () => {
    it('should return ', async () => {
      mockProductsService.getProductWithListBarcodeOnlyActive.mockResolvedValue([
        {
          barcode: '0500700050',
          parcode: '0500700050',
          idesc: 'สินค้า',
          ipunit3: '25.00',
          iacst: '14.50',
          untcode: '14',
          brncode: '00',
          igrcode: '00',
          iactive: 'Y',
          istatus: 'Y',
          untconv: '1',
        },
      ]);
      const order = {};
      const orderItems = [{}];
      const newItem = {
        sono: 'BL9914-221211-0003',
        iprod: '8880003336',
        soserlno: '001',
        soqty: '1.00',
        sopricunit: '25.00',
        sopricdisc: '0.00',
        solineamt: '25.00',
        socstunit: '13.42',
        untcode: '001',
        untconv: '1.00',
        qty: '1.00',
        soretflag: 'N',
        retqty: '0.00',
        solinetype: 'N',
        soinserttime: '16:02:49',
        socanceltime: '00:00:00',
        bldstatus: 'N',
        bld_link: 'U',
      };
      const orderItemDto: UpdateOrderItemDto = {
        barcode: '8880003336',
        line_type: 'Z',
        price_discount: '0.00',
        sale_qty: '24',
        items: ['0500700050'],
        unit_conversion: '1',
      };
      const itemFrees = [
        {
          warehouse: '991',
          sale_sku: '8880003336',
          free_sku: '0500700050',
          sale_qty: 12,
          free_qty: 1,
        },
      ];
      const itemUpdated = await ordersItemsFreeService.updateItem(
        order,
        orderItems,
        newItem,
        orderItemDto,
        itemFrees
      );
      console.log('itemUpdated', itemUpdated);
      expect(itemUpdated[0]).toMatchObject({
        soserlno: '001',
        soqty: '1.00',
        sopricunit: '25.00',
        sopricdisc: '0.00',
        solineamt: '25.00',
      });
      expect(itemUpdated[1]).toMatchObject({
        soserlno: '002',
        soqty: '2',
        sopricunit: '25',
        sopricdisc: '25',
        solineamt: '25.00',
      });
    });
  });

  describe('cancelItem', () => {
    it('should return ', async () => {
      const order = {};
      const orderItems = [
        {
          sono: 'BL9914-221211-0003',
          iprod: '8880003336',
          soserlno: '001',
          soqty: '1.00',
          sopricunit: '25.00',
          sopricdisc: '0.00',
          solineamt: '25.00',
          socstunit: '13.42',
          untcode: '001',
          untconv: '1.00',
          qty: '1.00',
          soretflag: 'N',
          retqty: '0.00',
          solinetype: 'Z',
          soinserttime: '16:02:49',
          socanceltime: '00:00:00',
          bldstatus: 'N',
          bld_link: 'U',
        },
        {
          sono: 'BL9914-221211-0003',
          iprod: '0500700050',
          soserlno: '002',
          soqty: '1.00',
          sopricunit: '25.00',
          sopricdisc: '25.00',
          solineamt: '0',
          socstunit: '13.42',
          untcode: '001',
          untconv: '1.00',
          qty: '1.00',
          soretflag: 'N',
          retqty: '0.00',
          solinetype: 'Z',
          soinserttime: '16:02:49',
          socanceltime: '00:00:00',
          bldstatus: 'N',
          bld_link: 'U',
        },
      ];
      const newItem = {
        sono: 'BL9914-221211-0003',
        iprod: '8880003336',
        soserlno: '001',
        soqty: '1.00',
        sopricunit: '25.00',
        sopricdisc: '0.00',
        solineamt: '25.00',
        socstunit: '13.42',
        untcode: '001',
        untconv: '1.00',
        qty: '1.00',
        soretflag: 'N',
        retqty: '0.00',
        solinetype: 'N',
        soinserttime: '16:02:49',
        socanceltime: '00:00:00',
        bldstatus: 'N',
        bld_link: 'U',
      };
      const orderItemDto: UpdateOrderItemDto = {
        line_type: 'C',
        price_discount: '0.00',
        sale_qty: '0',
        unit_conversion: '1',
      };
      const itemFrees = [
        {
          warehouse: '991',
          sale_sku: '8880003336',
          free_sku: '0500700050',
          sale_qty: 12,
          free_qty: 1,
        },
      ];
      const itemCanceled = await ordersItemsFreeService.cancelItem(
        order,
        orderItems,
        newItem,
        orderItemDto,
        itemFrees
      );
      console.log('itemCanceled', itemCanceled);
      expect(itemCanceled[0]).toMatchObject({
        soserlno: '001',
        solinetype: 'C',
        soqty: '0.00',
        bldstatus: 'C',
        sopricunit: '25.00',
        sopricdisc: '0.00',
        solineamt: '25.00',
      });
      expect(itemCanceled[1]).toMatchObject({
        soserlno: '002',
        solinetype: 'C',
        bldstatus: 'C',
        soqty: '0.00',
        sopricunit: '25.00',
        sopricdisc: '25.00',
        solineamt: '0',
      });
    });
  });
});
