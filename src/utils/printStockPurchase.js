export const printStockPurchase = (purchase) => {
  const printWindow = window.open('', '_blank')
  const printContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Purchase Invoice - ${purchase.invoiceNumber}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 20px;
            max-width: 800px;
            margin: 0 auto;
          }
          .header {
            text-align: center;
            border-bottom: 2px solid #333;
            padding-bottom: 20px;
            margin-bottom: 20px;
          }
          .invoice-info {
            display: flex;
            justify-content: space-between;
            margin-bottom: 20px;
          }
          .info-section {
            flex: 1;
          }
          .info-section h3 {
            margin-top: 0;
            color: #333;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
          }
          th, td {
            border: 1px solid #ddd;
            padding: 12px;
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
            margin-top: 20px;
            padding: 10px;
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
          <h1>Purchase Invoice</h1>
          <h2>${purchase.invoiceNumber}</h2>
        </div>
        <div class="invoice-info">
          <div class="info-section">
            <h3>Invoice Details</h3>
            <p><strong>Date:</strong> ${new Date(purchase.date).toLocaleDateString()}</p>
            <p><strong>Supplier:</strong> ${purchase.supplierName || 'N/A'}</p>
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
            ${purchase.items.map(item => `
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
              <td><strong>PKR ${purchase.totalAmount.toFixed(2)}</strong></td>
            </tr>
          </tfoot>
        </table>
        ${purchase.narration ? `
          <div class="narration">
            <strong>Narration:</strong> ${purchase.narration}
          </div>
        ` : ''}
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
