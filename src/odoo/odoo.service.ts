import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as xmlrpc from 'xmlrpc';
@Injectable()
export class OdooService implements OnModuleInit {
  private logger = new Logger(OdooService.name);

  private url: URL;
  private host = 'localhost';
  private port = 80;
  private db = '';
  private username = '';
  private password = '';

  private isSecure = false;
  private uid = undefined;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    // this.logger.debug('onModuleInit');
    // this.logger.debug(JSON.stringify(this.configService));
    // if (this.configService.get('odoo.username')) {
    //   this.username = this.configService.get('odoo.username');
    // }
    // if (this.configService.get('odoo.password')) {
    //   this.password = this.configService.get('odoo.password');
    // }
    // this.logger.debug(this.host);
    // this.logger.debug(this.db);
    // this.logger.debug(this.port);
    // this.logger.debug(this.username);
    // this.logger.debug(this.password);
    // this.logger.debug(this.isSecure);
    // await this.getVersion();
    // await this.getAuth();
    // // !: test call xmlrpc
    // const list = await this.execute_kw(
    //   'hr.employee',
    //   'search',
    //   [[['gender', '=', 'male']]],
    //   { offset: 0, limit: 5, order: 'name desc' },
    // );
    // this.logger.debug(list);
    // // !: test call xmlrpc
    // const read = await this.execute_kw('hr.employee', 'read', [list], {
    //   fields: ['name', 'country_id'],
    // });
    // this.logger.debug(JSON.stringify(read));

    this.init();
  }

  init() {
    // if (!process.env.ODOO_HOST) {
    //   this.logger.log(`Not found ODOO_HOST in .env`);
    //   return;
    // }
    // this.logger.debug(process.env.ODOO_HOST);

    // this.setInitUrl();

    // if (this.configService.get('odoo.database')) {
    //   this.db = this.configService.get('odoo.database');
    // }
  }

  setInitUrl(url?: string) {
    if (this.configService.get('odooTJWarehouse.host')) {
      this.url = new URL(url || this.configService.get('odooTJWarehouse.host'));
    }

    if (this.url.host) this.host = this.url.host;
    if (this.url.port) this.port = parseInt(this.url.port, 10);
    if (this.url.protocol === 'https:') {
      this.isSecure = this.url.protocol === 'https:';
      this.port = 443;
    }
  }

  async setConnection({
    username,
    password,
    database,
    url,
  }: {
    username: string;
    password: string;
    database?: string;
    url?: string;
  }) {
    this.username = username;
    this.password = password;

    if (database) {
      this.db = database;
    }

    if (url) {
      this.setInitUrl(url);
    }

    await this.getAuth();
  }

  getClientCommon() {
    // return client;
    if (this.isSecure) {
      const client = xmlrpc.createSecureClient({
        host: this.host,
        port: this.port,
        path: '/xmlrpc/2/common',
      });

      return client;
    }

    const client = xmlrpc.createClient({
      host: this.host,
      port: this.port,
      path: '/xmlrpc/2/common',
    });

    return client;
  }
  getClientObject() {
    // return client;
    if (this.isSecure) {
      const client = xmlrpc.createSecureClient({
        host: this.host,
        port: this.port,
        path: '/xmlrpc/2/object',
      });

      return client;
    }

    const client = xmlrpc.createClient({
      host: this.host,
      port: this.port,
      path: '/xmlrpc/2/object',
    });

    return client;
  }

  getClientReport() {
    const client = xmlrpc.createSecureClient({
      host: this.host,
      port: this.port,
      path: '/xmlrpc/2/report',
    });

    return client;
  }

  async getVersion(): Promise<any> {
    try {
      const version = await this.methodCall('version');
      if (!version) {
        this.logger.log('Not Found');
      }
      this.logger.log(JSON.stringify(version));
      return version;
    } catch (error) {
      this.logger.error(error);
    }
  }

  getUID() {
    return this.uid
  }

  async getAuth() {
    this.logger.log('authentication');
    const params = [];
    params.push(this.db);
    params.push(this.username);
    params.push(this.password);
    params.push({});

    try {
      const uid = await this.methodCall('authenticate', params);
      if (!uid) {
        this.logger.log('Not Found');
      }
      this.logger.log('uid: ' + uid);
      this.uid = uid;
    } catch (error) {
      this.logger.error(error);
    }
  }

  methodCall(method: string, params: any[] = []) {
    return new Promise((resolve, reject) => {
      this.getClientCommon().methodCall(
        method,
        params,
        function (error, value) {
          if (error) {
            reject(error);
          }

          resolve(value);
        },
      );
    });
  }

  methodCallObject(method: string, params: any[] = []) {
    return new Promise((resolve, reject) => {
      this.getClientObject().methodCall(
        method,
        params,
        function (error, value) {
          if (error) {
            reject(error);
          }

          resolve(value);
        },
      );
    });
  }

  async execute_kw(
    model: string,
    method: string,
    params: any[] = [],
    option = {},
  ) {
    try {
      const inParams = [];
      inParams.push(this.db);
      inParams.push(this.uid);
      inParams.push(this.password);
      inParams.push(model);
      inParams.push(method);
      inParams.push(params);
      if (Object.keys(option).length) {
        inParams.push(option);
      }
      return await this.methodCallObject('execute_kw', inParams);
    } catch (error) {
      return error;
    }
  }
  async exec_workflow(model: string, method: string, params: any[] = []) {
    try {
      const inParams = [];
      inParams.push(this.db);
      inParams.push(this.uid);
      inParams.push(this.password);
      inParams.push(model);
      inParams.push(method);
      for (let i = 0; i < params.length; i++) {
        inParams.push(params[i]);
      }
      return await this.methodCallObject('exec_workflow', inParams);
    } catch (error) {
      return error;
    }
  }
}
