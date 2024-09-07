// import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
// import { Request, Response, NextFunction } from 'express';
// import { AccountService } from 'src/domain/account/account.service';

// @Injectable()
// export class BasicAuthMiddleware implements NestMiddleware {
//     constructor(
//         private accountService : AccountService
//     ){}
//   async use(req: Request, res: Response, next: NextFunction) {
//     const authHeader = req.headers['authorization'];

//     if (!authHeader) {
//       throw new UnauthorizedException('Missing Authorization header');
//     }

//     const [type, credentials] = authHeader.split(' ');

//     if (type !== 'Basic' || !credentials) {
//       throw new UnauthorizedException('Invalid Authorization header');
//     }

//     const decodedCredentials = Buffer.from(credentials, 'base64').toString('utf8');
//     const [username, password] = decodedCredentials.split(':');
//     const checkCredentials = await this.accountService.findCredential(username , password)

//     if (!checkCredentials) {
//       throw new UnauthorizedException('Invalid credentials');
//     }

//     next();
//   }
// }
