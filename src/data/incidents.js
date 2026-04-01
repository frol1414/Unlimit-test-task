export const PAST_INCIDENTS = [
  {
    id: 'INC-101',
    title: 'Customers cannot pay by card',
    description:
      'In payment-service logs we see massive timeouts when calling the PayGate provider. ' +
      'The issue started around 12:05 UTC. No other metric anomalies were noticed.',
    category: 'External payment provider issue',
    services: ['payment-service'],
    keywords: ['timeout', 'paygate', 'payment', 'card', 'provider', 'transaction'],
  },
  {
    id: 'INC-102',
    title: 'Sharp increase in response time for /payments/create',
    description:
      'DB dashboards show high CPU and many long-running queries from reporting-service. ' +
      'Some customers receive 504 Gateway Timeout from api-gateway.',
    category: 'DB degradation caused by reporting',
    services: ['payment-service', 'reporting-service', 'api-gateway'],
    keywords: ['db', 'database', 'cpu', 'query', 'slow', 'timeout', '504', 'reporting', 'latency'],
  },
  {
    id: 'INC-103',
    title: 'Users do not receive top-up confirmation emails',
    description:
      'Money is credited successfully, balances are correct. ' +
      'In notification-service logs there are intermittent connection errors to the SMTP provider.',
    category: 'Notification delivery issue',
    services: ['notification-service'],
    keywords: ['email', 'smtp', 'notification', 'sms', 'confirmation', 'delivery', 'mail'],
  },
  {
    id: 'INC-104',
    title: 'Some customers cannot log in via the mobile app',
    description:
      'auth-service responds with 401 errors. Logs show messages about invalid token signatures. ' +
      'No large-scale failures in other services.',
    category: 'User authentication errors',
    services: ['auth-service'],
    keywords: ['login', 'auth', '401', 'token', 'signature', 'authentication', 'unauthorized'],
  },
];
