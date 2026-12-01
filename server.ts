import * as http from 'http';
import { PedidoService, DescontoComum } from './pedido';

const service = new PedidoService(new DescontoComum());

let totalRequisicoes = 0;
let totalErros = 0;
let tempoTotalMs = 0;

const server = http.createServer((req, res) => {
  const inicio = Date.now();
  totalRequisicoes++;
  res.setHeader('Content-Type', 'application/json');

  if (req.url === '/health') {
    tempoTotalMs += Date.now() - inicio;
    res.end(JSON.stringify({ status: 'ok' }));
    return;
  }

  if (req.url === '/metrics') {
    const tempoMedio = totalRequisicoes > 0 ? tempoTotalMs / totalRequisicoes : 0;
    const metrics = [
      '# HELP http_requests_total Total de requisicoes',
      '# TYPE http_requests_total counter',
      `http_requests_total ${totalRequisicoes}`,
      '# HELP http_errors_total Total de erros',
      '# TYPE http_errors_total counter',
      `http_errors_total ${totalErros}`,
      '# HELP http_request_duration_ms Tempo medio em ms',
      '# TYPE http_request_duration_ms gauge',
      `http_request_duration_ms ${tempoMedio.toFixed(2)}`,
      '# HELP pedido_calculo_total Exemplo de metrica de dominio',
      '# TYPE pedido_calculo_total gauge',
      `pedido_calculo_total ${service.calcularTotal({ itens: [{ p: 100, q: 2 }] })}`
    ].join('\n');
    res.setHeader('Content-Type', 'text/plain');
    res.end(metrics);
    return;
  }

  if (req.url === '/calcular') {
    try {
      const total = service.calcularTotal({ itens: [{ p: 50, q: 2 }] });
      tempoTotalMs += Date.now() - inicio;
      res.end(JSON.stringify({ total }));
    } catch (e) {
      totalErros++;
      res.statusCode = 500;
      res.end(JSON.stringify({ erro: 'falha no calculo' }));
    }
    return;
  }

  totalErros++;
  res.statusCode = 404;
  res.end(JSON.stringify({ erro: 'not found' }));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(JSON.stringify({ level: 'info', msg: 'server_started', port: PORT }));
});
