import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { MetricsService } from './metrics.service';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metrics: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const start = process.hrtime.bigint();

    const httpCtx = context.switchToHttp();
    const req = httpCtx.getRequest<Request & { route?: { path?: string } }>();
    const res = httpCtx.getResponse<Response>();

    const method = (req.method || 'UNKNOWN').toUpperCase();
    // Prefer the route template (e.g., /users/:id) to avoid high-cardinality labels
    const route =
      (req as any).route?.path ||
      (req as any).baseUrl ||
      (req as any).path ||
      (req as any).originalUrl ||
      'unknown_route';

    // Optionally skip measuring the metrics endpoint itself
    const isMetrics = typeof route === 'string' && route.startsWith('/metrics');

    return next.handle().pipe(
      finalize(() => {
        if (isMetrics) return;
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
