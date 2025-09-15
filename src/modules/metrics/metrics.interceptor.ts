import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { MetricsService } from './metrics.service';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metrics: MetricsService) {}

  private normalizeRoute(req: Request & { route?: { path?: string } }): string {
    // ใช้ route template จาก router ก่อน (เช่น /users/:id)
    const templated = (req as any).route?.path;
    if (typeof templated === 'string') return templated;

    // Fallback: normalize path ให้มี cardinality ต่ำ
    const rawPath = (req.originalUrl || req.url || '/').split('?')[0] || '/';
    const segments = rawPath.split('/').filter(Boolean).slice(0, 4); // จำกัดความลึก
    const mapped = segments.map((seg) => {
      if (/^\d+$/.test(seg)) return ':id';
      if (/^[0-9a-fA-F-]{36}$/.test(seg)) return ':uuid';
      if (/^[0-9a-fA-F]{24}$/.test(seg)) return ':objectId';
      if (/^\d{4}-\d{2}-\d{2}$/.test(seg)) return ':date';
      return seg.length > 64 ? ':blob' : seg;
    });
    return '/' + mapped.join('/');
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const start = process.hrtime.bigint();

    const httpCtx = context.switchToHttp();
    const req = httpCtx.getRequest<Request & { route?: { path?: string } }>();
    const res = httpCtx.getResponse<Response>();

    const method = (req.method || 'UNKNOWN').toUpperCase();
    const route = this.normalizeRoute(req);

    // ไม่วัด /metrics เอง
    if (route.startsWith('/metrics')) {
      return next.handle();
    }

    return next.handle().pipe(
      finalize(() => {
        const durationNs = process.hrtime.bigint() - start;
        const durationSec = Number(durationNs) / 1e9;
        const statusCode = (res?.statusCode ?? 0).toString();

        this.metrics.httpRequestsTotal.labels(method, route, statusCode).inc();
        this.metrics.httpRequestDurationSeconds
          .labels(method, route, statusCode)
          .observe(durationSec);
      })
    );
  }
}
