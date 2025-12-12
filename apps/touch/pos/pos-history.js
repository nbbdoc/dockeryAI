POS.showCompleted = function() {
  const div = document.getElementById('completedOrders');
  
  if (this.state.completedOrders.length === 0) {
    div.innerHTML = '<p style="text-align: center; color: #999; padding: 40px;">No completed orders</p>';
  } else {
    div.innerHTML = '';
    const reversed = this.state.completedOrders.slice().reverse();
    reversed.forEach(order => {
      // Calculate if order is fully or partially refunded for the list view
      const refundCount = order.items.filter(i => i.refunded).length;
      let statusText = order.paid ? '✓ Paid' : 'Pending';
      if (refundCount === order.items.length && order.items.length > 0) statusText = '↩ Fully Refunded';
      else if (refundCount > 0) statusText = '⚠ Partially Refunded';

      const orderDiv = document.createElement('div');
      orderDiv.className = 'completed-order';
      orderDiv.innerHTML = `
        <div class="order-header-info">
          <span>Order #${order.id}</span>
          <span>$${order.total.toFixed(2)}</span>
        </div>
        <div class="order-time">${order.timestamp}</div>
        <div style="font-size: 12px; color: #666; margin-top: 5px;">
          ${order.items.length} item(s) - ${statusText}
        </div>
      `;
      orderDiv.addEventListener('click', () => this.showOrderDetail(order));
      div.appendChild(orderDiv);
    });
  }
  
  this.showModal('completedModal');
};

POS.showOrderDetail = function(order) {
  // We list all items individually now to show refund status per item
  const itemsList = order.items.map(item => {
    const isRefunded = item.refunded === true;
    const style = isRefunded ? 'text-decoration: line-through; color: #999;' : '';
    const tag = isRefunded ? '<span style="background:#ffebee; color:#c62828; padding:2px 6px; border-radius:4px; font-size:11px; margin-left:8px; text-decoration:none; display:inline-block;">REFUNDED</span>' : '';
    
    return `
      <div class="order-detail-item" style="${style}">
        <span>${item.name} ${tag}</span>
        <span>$${item.price.toFixed(2)}</span>
      </div>
    `;
  }).join('');

  // Calculate refundable items left
  const hasRefundableItems = order.items.some(i => !i.refunded);

  const content = document.getElementById('orderDetailContent');
  content.innerHTML = `
    <div class="order-detail-section">
      <div style="font-size: 18px; font-weight: 600; margin-bottom: 10px;">Order #${order.id}</div>
      <div style="color: #666; margin-bottom: 15px;">${order.timestamp}</div>
      
      <div class="order-detail-items">
        ${itemsList}
      </div>
      
      <div style="margin-top: 15px; padding-top: 15px; border-top: 2px solid #ddd;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <span>Subtotal:</span>
          <span>$${order.subtotal.toFixed(2)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <span>Discount:</span>
          <span>$${order.discount.toFixed(2)}${order.discountPercent ? ' (' + order.discountPercent.toFixed(1) + '%)' : ''}</span>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 20px; font-weight: 700; padding-top: 10px; border-top: 2px solid #ddd;">
          <span>Total:</span>
          <span>$${order.total.toFixed(2)}</span>
        </div>
      </div>
      
      <div style="text-align: center; margin-top: 15px; padding: 12px; background: ${order.paid ? '#d4edda' : '#fff3cd'}; border-radius: 8px; color: ${order.paid ? '#155724' : '#856404'}; font-weight: 600;">
        ${order.paid ? '✓ PAID' : 'PENDING'}
      </div>
    </div>
    
    ${order.paid && hasRefundableItems ? `
      <div style="margin-top: 20px;">
        <button class="btn btn-warning" id="refundOrderBtn" style="width: 100%; padding: 18px; font-size: 16px;">Issue Refund</button>
      </div>
    ` : ''}
  `;

  if (order.paid && hasRefundableItems) {
    // Use a small timeout to ensure DOM is ready
    setTimeout(() => {
      const btn = document.getElementById('refundOrderBtn');
      if (btn) {
        btn.addEventListener('click', () => this.showRefundOptions(order));
      }
    }, 0);
  }

  this.closeModal('completedModal');
  this.showModal('orderDetailModal');
};

POS.showRefundOptions = function(order) {
  const existingModal = document.getElementById('refundModal');
  if (existingModal) {
    existingModal.remove();
  }

  // Filter only items that haven't been refunded yet
  const refundableItems = order.items.filter(item => !item.refunded);

  const itemsList = refundableItems.map(item => {
    return `
      <div class="order-detail-item" style="cursor: pointer; transition: background 0.2s;" 
           data-item-id="${item.orderItemId}" 
           data-item-price="${item.price}">
        <span>${item.name}</span>
        <div style="display: flex; align-items: center; gap: 10px;">
          <span>$${item.price.toFixed(2)}</span>
          <input type="checkbox" class="refund-item-checkbox" style="width: 20px; height: 20px; cursor: pointer;">
        </div>
      </div>
    `;
  }).join('');

  const modal = document.createElement('div');
  modal.className = 'modal active';
  modal.id = 'refundModal';
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 500px;">
      <div class="modal-header">Issue Refund - Order #${order.id}</div>
      
      <div style="margin-bottom: 20px;">
        <div style="font-weight: 600; margin-bottom: 10px;">Select items to refund:</div>
        <div class="order-detail-items" id="refundItemsList" style="max-height: 300px; overflow-y: auto;">
          ${itemsList}
        </div>
      </div>
      
      <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <span>Items Selected:</span>
          <span id="refundCount">0</span>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 20px; font-weight: 700; color: #e74c3c;">
          <span>Refund Amount:</span>
          <span id="refundAmount">$0.00</span>
        </div>
      </div>
      
      <div class="input-group">
        <label>Manager Code:</label>
        <input type="password" id="refundManagerCode" placeholder="Enter code">
      </div>
      
      <div class="action-buttons">
        <button class="btn btn-danger" id="processRefundBtn">Process Refund</button>
        <button class="btn btn-secondary" id="cancelRefundBtn">Cancel</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  const checkboxes = modal.querySelectorAll('.refund-item-checkbox');
  const refundAmountSpan = modal.querySelector('#refundAmount');
  const refundCountSpan = modal.querySelector('#refundCount');
  
  checkboxes.forEach(checkbox => {
    const itemDiv = checkbox.closest('.order-detail-item');
    itemDiv.addEventListener('click', (e) => {
      if (e.target !== checkbox) {
        checkbox.checked = !checkbox.checked;
        updateRefundAmount();
      }
    });
    checkbox.addEventListener('change', updateRefundAmount);
  });
  
  const updateRefundAmount = () => {
    let total = 0;
    let count = 0;
    checkboxes.forEach(checkbox => {
      if (checkbox.checked) {
        const itemDiv = checkbox.closest('.order-detail-item');
        total += parseFloat(itemDiv.dataset.itemPrice);
        count++;
      }
    });
    refundAmountSpan.textContent = '$' + total.toFixed(2);
    refundCountSpan.textContent = count;
  };
  
  modal.querySelector('#processRefundBtn').addEventListener('click', () => {
    const code = modal.querySelector('#refundManagerCode').value;
    if (code !== this.state.managerCode) {
      this.showMessageModal('Invalid Manager Code', 'The manager code you entered is incorrect. Please try again.');
      return;
    }
    
    let refundTotal = 0;
    const itemsToRefund = [];

    checkboxes.forEach(checkbox => {
      if (checkbox.checked) {
        const itemDiv = checkbox.closest('.order-detail-item');
        refundTotal += parseFloat(itemDiv.dataset.itemPrice);
        itemsToRefund.push(parseFloat(itemDiv.dataset.itemId));
      }
    });
    
    if (itemsToRefund.length === 0) {
      this.showMessageModal('No Items Selected', 'Please select at least one item to refund.');
      return;
    }
    
    modal.remove();
    this.showDrawerRefund(order, refundTotal, itemsToRefund);
  });
  
  modal.querySelector('#cancelRefundBtn').addEventListener('click', () => {
    modal.remove();
  });
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.remove();
    }
  });
};

POS.showDrawerRefund = function(order, refundAmount, itemIdsToRefund) {
  const existingModal = document.getElementById('drawerRefundModal');
  if (existingModal) {
    existingModal.remove();
  }

  const modal = document.createElement('div');
  modal.className = 'modal active';
  modal.id = 'drawerRefundModal';
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 400px;">
      <div class="modal-header">💰 Open Drawer - Refund</div>
      <div style="text-align: center; padding: 20px; font-size: 18px;">
        <p style="margin-bottom: 15px;">Cash drawer signal sent</p>
        <div style="background: #fff3cd; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
          <div style="font-size: 14px; color: #856404; margin-bottom: 5px;">Refund Amount</div>
          <div style="font-size: 32px; font-weight: 700; color: #856404;">$${refundAmount.toFixed(2)}</div>
        </div>
        <p style="font-weight: 600;">Did refund complete successfully?</p>
      </div>
      <div class="action-buttons">
        <button class="btn btn-primary" id="refundYesBtn" style="padding: 25px; font-size: 18px;">✓ Refunded: Yes</button>
        <button class="btn btn-danger" id="refundNoBtn" style="order: -1; align-self: flex-start; padding: 10px 20px; font-size: 14px;">✕ No</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  console.log('🔔 DRAWER OPEN SIGNAL - Refund: $' + refundAmount.toFixed(2));
  
  modal.querySelector('#refundYesBtn').addEventListener('click', () => {
    const orderInState = this.state.completedOrders.find(o => o.id === order.id);
    if (orderInState) {
      orderInState.items.forEach(item => {
        if (itemIdsToRefund.includes(item.orderItemId)) {
          item.refunded = true;
        }
      });
    }

    modal.remove();
    
    const detailModal = document.getElementById('orderDetailModal');
    if (detailModal) {
      detailModal.classList.remove('active');
    }

    this.showMessageModal('Refund Complete', 'Refund of $' + refundAmount.toFixed(2) + ' has been processed.');
    this.showCompleted();
  });
  
  modal.querySelector('#refundNoBtn').addEventListener('click', () => {
    modal.remove();
  });
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.remove();
    }
  });
};