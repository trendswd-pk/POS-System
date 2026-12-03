export const printStockReturn = (return_) => {
  const printWindow = window.open('', '_blank')
  const printContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Stock Return - ${return_.returnNumber}</title>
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
          <h1>Stock Return</h1>
          <h2>${return_.returnNumber}</h2>
        </div>
        <div class="invoice-info">
          <div class="info-section">
            <h3>Return Details</h3>
            <p><strong>Date:</strong> ${new Date(return_.date).toLocaleDateString()}</p>
            <p><strong>Supplier:</strong> ${return_.supplierName || 'N/A'}</p>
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
            ${return_.items.map(item => `
              <tr>
                <td>${item.itemName}</td>
                <td>${item.quantity}</td>
                <td>PKR ${(item.price || 0).toFixed(2)}</td>
                <td>PKR ${((item.quantity || 0) * (item.price || 0)).toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr class="total-row">
              <td colspan="3" style="text-align: right;"><strong>Total Amount:</strong></td>
              <td><strong>PKR ${(return_.totalAmount || 0).toFixed(2)}</strong></td>
            </tr>
          </tfoot>
        </table>
        ${return_.narration ? `
          <div class="narration">
            <strong>Narration:</strong> ${return_.narration}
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
