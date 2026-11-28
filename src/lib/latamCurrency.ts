export type LatamCountryCode = 'BO' | 'PE' | 'CO' | 'MX' | 'AR' | 'CL' | 'US';

export interface LatamCurrencyConfig {
  code: LatamCountryCode;
  country: string;
  currencyCode: string;
  symbol: string;
  perBsDemo: number;
  decimals: number;
  localMethodName: string;
  localMethodHint: string;
  defaultCity: string;
}

// Tasas referenciales de demostración (no son cotizaciones reales de mercado)
export const LATAM_CURRENCIES: LatamCurrencyConfig[] = [
  {
    code: 'BO',
    country: 'Bolivia',
    currencyCode: 'BOB',
    symbol: 'Bs',
    perBsDemo: 1,
    decimals: 0,
    localMethodName: 'QR Simple Bancario / Tigo Money',
    localMethodHint: 'Escanea desde cualquier app bancaria boliviana',
    defaultCity: 'La Paz, Bolivia',
  },
  {
    code: 'PE',
    country: 'Perú',
    currencyCode: 'PEN',
    symbol: 'S/',
    perBsDemo: 0.54,
    decimals: 2,
    localMethodName: 'Yape / Plin / QR Interoperado',
    localMethodHint: 'Pago instantáneo en soles peruanos',
    defaultCity: 'Lima, Perú',
  },
  {
    code: 'CO',
    country: 'Colombia',
    currencyCode: 'COP',
    symbol: 'COP $',
    perBsDemo: 590,
    decimals: 0,
    localMethodName: 'Nequi / Daviplata / PSE',
    localMethodHint: 'Transferencia local en pesos colombianos',
    defaultCity: 'Medellín, Colombia',
  },
  {
    code: 'MX',
    country: 'México',
    currencyCode: 'MXN',
    symbol: 'MX$',
    perBsDemo: 2.85,
    decimals: 0,
    localMethodName: 'SPEI / CoDi / Tarjeta',
    localMethodHint: 'Liquidación local en pesos mexicanos',
    defaultCity: 'Ciudad de México, México',
  },
  {
    code: 'AR',
    country: 'Argentina',
    currencyCode: 'ARS',
    symbol: 'ARS $',
    perBsDemo: 145,
    decimals: 0,
    localMethodName: 'MercadoPago / Alias QR',
    localMethodHint: 'Pago en pesos argentinos convertido a custodia digital',
    defaultCity: 'Buenos Aires, Argentina',
  },
  {
    code: 'CL',
    country: 'Chile',
    currencyCode: 'CLP',
    symbol: 'CLP $',
    perBsDemo: 138,
    decimals: 0,
    localMethodName: 'Webpay / CuentaRUT',
    localMethodHint: 'Pago local en pesos chilenos',
    defaultCity: 'Santiago, Chile',
  },
  {
    code: 'US',
    country: 'Dólar Digital (LATAM)',
    currencyCode: 'USDC',
    symbol: '$',
    perBsDemo: 0.145,
    decimals: 2,
    localMethodName: 'Tarjeta Internacional / USDC',
    localMethodHint: 'Equivalente directo en dólar digital sin fronteras',
    defaultCity: 'Envío Internacional LATAM',
  },
];

export function getLatamCurrency(code: LatamCountryCode): LatamCurrencyConfig {
  return LATAM_CURRENCIES.find((c) => c.code === code) || LATAM_CURRENCIES[0];
}

export function formatLatamPrice(priceBs: number, code: LatamCountryCode): string {
  const cfg = getLatamCurrency(code);
  const converted = priceBs * cfg.perBsDemo;
  const formatted = converted.toLocaleString('es-BO', {
    minimumFractionDigits: cfg.decimals,
    maximumFractionDigits: cfg.decimals,
  });
  return `${cfg.symbol} ${formatted}`;
}
