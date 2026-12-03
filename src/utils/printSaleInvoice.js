import { getSettingsSync } from './storage'

export function printSaleInvoice(sale) {
  const printWindow = window.open('', '_blank')
  if (!printWindow) return
  const brand = getSettingsSync()
  const brandMetaLine = [brand.tagline, brand.address, brand.phone, brand.email]
    .filter(Boolean)
    .join(' | ')
  const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Sale Invoice - ${sale.invoiceNumber}</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              padding: 16px;
              max-width: 800px;
              margin: 0 auto;
              font-size: 13px;
              color: #222;
            }
            .header {
              text-align: center;
              border-bottom: 2px solid #333;
              padding-bottom: 8px;
              margin-bottom: 12px;
            }
            .header h1 {
              margin: 0;
              font-size: 22px;
              line-height: 1.2;
            }
            .brand-meta {
              color: #555;
              font-size: 12px;
              margin: 3px 0 0;
              line-height: 1.35;
            }
            .doc-line {
              margin: 6px 0 0;
              font-size: 14px;
              font-weight: 700;
              line-height: 1.3;
            }
            .invoice-info {
              display: flex;
              justify-content: space-between;
              margin-bottom: 12px;
              gap: 12px;
            }
            .info-section {
              flex: 1;
            }
            .info-section h3 {
              margin: 0 0 4px;
              color: #333;
              font-size: 13px;
            }
            .info-section p {
              margin: 2px 0;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 12px;
            }
            th, td {
              border: 1px solid #ddd;
              padding: 8px 10px;
              text-align: left;
            }
            th {
              background-color: #f5f5f5;
              font-weight: bold;
            }
            .total-row {
              font-weight: bold;
              background-color: #f9f9f9;
            }
            .narration {
              margin-top: 12px;
              padding: 8px 10px;
              background-color: #f9f9f9;
              border-radius: 5px;
            }
            @media print {
              body {
                padding: 0;
              }
              .no-print {
                display: none;
              }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${brand.brandName}</h1>
            ${brandMetaLine ? `<div class="brand-meta">${brandMetaLine}</div>` : ''}
            <div class="doc-line">Sale Invoice · ${sale.invoiceNumber}</div>
          </div>
          <div class="invoice-info">
            <div class="info-section">
              <h3>Invoice Details</h3>
              <p><strong>Date:</strong> ${new Date(sale.date).toLocaleDateString()} &nbsp;|&nbsp; <strong>Customer:</strong> ${sale.customerName || 'N/A'}</p>
              ${sale.narration ? `<p><strong>Narration:</strong> ${sale.narration}</p>` : ''}
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Item Name</th>
                <th>Quantity</th>
                <th>Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${sale.items.map(item => `
                <tr>
                  <td>${item.itemName}</td>
                  <td>${item.quantity}</td>
                  <td>PKR ${item.price.toFixed(2)}</td>
                  <td>PKR ${(item.quantity * item.price).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr class="total-row">
                <td colspan="3" style="text-align: right;"><strong>Total Amount:</strong></td>
                <td><strong>PKR ${sale.totalAmount.toFixed(2)}</strong></td>
              </tr>
            </tfoot>
          </table>
          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
      </html>
    `
  printWindow.document.write(printContent)
  printWindow.document.close()
}
