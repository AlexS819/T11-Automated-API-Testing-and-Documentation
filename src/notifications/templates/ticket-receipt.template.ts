export interface TicketReceiptData {
  ticketId: string;
  eventTitle: string;
  eventLocation: string;
  eventDate: Date;
  venue: string;
  sector: number;
  seatNumber: number;
  price: number;
  customerEmail: string;
  qrUrl: string;
}

function formatEventDate(date: Date): string {
  return new Intl.DateTimeFormat('uk-UA', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Kyiv',
  }).format(date);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildTicketReceiptEmail(data: TicketReceiptData): string {
  const price = new Intl.NumberFormat('uk-UA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(data.price));

  const shortCode = `AF-${data.ticketId.slice(0, 8).toUpperCase()}`;
  const seat = `Сектор ${data.sector} · місце ${data.seatNumber}`;

  return `<!doctype html>
<html lang="uk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Бронювання підтверджено</title>
</head>
<body style="margin:0;padding:0;background:#ece9e2;font-family:'Segoe UI',Arial,sans-serif;color:#20242a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ece9e2;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #d9d3c6;">
          <tr>
            <td style="background:#1d2126;padding:18px 28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-size:15px;letter-spacing:4px;color:#ffffff;font-weight:600;">
                    АФІША<span style="color:#d7a24a;">.</span>
                  </td>
                  <td align="right" style="font-family:Consolas,'Courier New',monospace;font-size:10px;letter-spacing:2px;color:#8f98a3;">
                    КВИТОК / РЕЗЕРВАЦІЯ
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:34px 28px 10px;">
              <div style="font-family:Consolas,'Courier New',monospace;font-size:11px;letter-spacing:2px;color:#a6752b;text-transform:uppercase;">
                Місце у черзі закріплено
              </div>
              <h1 style="margin:10px 0 8px;font-size:27px;line-height:1.2;font-weight:600;color:#1d2126;">
                Бронювання підтверджено
              </h1>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#5c636c;">
                ${escapeHtml(data.customerEmail)}, ваше місце на подію
                «${escapeHtml(data.eventTitle)}» заброньовано. Нижче — квитанція,
                яку достатньо показати на вході.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 28px 6px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px dashed #c9c1b2;background:#faf8f3;">
                <tr>
                  <td style="padding:20px 22px;vertical-align:top;">
                    <div style="font-size:10px;letter-spacing:2px;color:#8b8477;text-transform:uppercase;">Код квитка</div>
                    <div style="margin-top:4px;font-family:Consolas,'Courier New',monospace;font-size:20px;font-weight:700;color:#1d2126;">
                      ${shortCode}
                    </div>
                    <div style="margin-top:16px;font-size:10px;letter-spacing:2px;color:#8b8477;text-transform:uppercase;">Місце</div>
                    <div style="margin-top:3px;font-size:15px;color:#1d2126;">${seat}</div>
                  </td>
                  <td align="right" style="padding:16px 20px;width:140px;">
                    <img src="cid:ticket-qr" width="120" height="120" alt="QR-код квитка"
                         style="display:block;border:1px solid #e3ddd1;background:#ffffff;">
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px 4px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;color:#20242a;">
                <tr>
                  <td style="padding:9px 0;color:#7a7f87;width:150px;">Подія</td>
                  <td style="padding:9px 0;font-weight:600;">${escapeHtml(data.eventTitle)}</td>
                </tr>
                <tr>
                  <td style="padding:9px 0;color:#7a7f87;border-top:1px solid #efebe2;">Дата й час</td>
                  <td style="padding:9px 0;border-top:1px solid #efebe2;">${formatEventDate(data.eventDate)}</td>
                </tr>
                <tr>
                  <td style="padding:9px 0;color:#7a7f87;border-top:1px solid #efebe2;">Локація</td>
                  <td style="padding:9px 0;border-top:1px solid #efebe2;">${escapeHtml(data.eventLocation)} · ${escapeHtml(data.venue)}</td>
                </tr>
                <tr>
                  <td style="padding:9px 0;color:#7a7f87;border-top:1px solid #efebe2;">Сума</td>
                  <td style="padding:9px 0;border-top:1px solid #efebe2;">${price} ₴</td>
                </tr>
                <tr>
                  <td style="padding:9px 0;color:#7a7f87;border-top:1px solid #efebe2;">Отримувач</td>
                  <td style="padding:9px 0;border-top:1px solid #efebe2;font-family:Consolas,'Courier New',monospace;font-size:12px;">${escapeHtml(data.customerEmail)}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 28px 6px;">
              <a href="${escapeHtml(data.qrUrl)}"
                 style="display:inline-block;background:#1d2126;color:#ffffff;text-decoration:none;padding:12px 22px;font-size:13px;">
                Відкрити квиток у застосунку
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px 30px;">
              <p style="margin:0;font-size:12px;line-height:1.6;color:#8b8477;">
                QR-код згенеровано для квитка ${escapeHtml(data.ticketId)}.
                Не передавайте його стороннім особам: на вході перевіряється
                однократність сканування.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#f5f2eb;border-top:1px solid #e6e0d4;padding:16px 28px;">
              <div style="font-family:Consolas,'Courier New',monospace;font-size:10px;letter-spacing:1.5px;color:#8b8477;">
                АФІША · ЧЕРГА ПОДІЙ · ЛИСТ СФОРМОВАНО АВТОМАТИЧНО
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
