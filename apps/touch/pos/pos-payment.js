POS.showDiscount = function() {
  this.state.discountInput = '';
  document.getElementById('discountDisplay').textContent = '$0.00';
  document.getElementById('managerCode').value = '';
  
  // Update discount modal to include % option
  const discountModal = document.getElementById('discountModal');
  const existingToggle = discountModal.querySelector('.discount-type-toggle');
  if (!existingToggle) {
    const inputGroup = discountModal.querySelector('.input-group');
    const toggle = document.createElement('div');
    toggle.className = 'discount-type-toggle';
    toggle.style.cssText = 'display: flex; gap: 10px; margin-bottom: 15px;';
    toggle.innerHTML = `
      <button class="btn btn-secondary" id="discountDollarBtn" style="flex: 1;">$ Amount</button>
      <button class="btn btn-secondary" id="discountPercentBtn" style="flex: 1;">% Percent</button>
    `;
    inputGroup.parentNode.insertBefore(toggle, inputGroup);
    
    this.state.discountType = 'dollar';
    document.getElementById('discountDollarBtn').style.background = '#27ae60';
    
    document.getElementById('discountDollarBtn').addEventListener('click', () => {
      this.state.discountType = 'dollar';
      document.getElementById('discountDollarBtn').style.background = '#27ae60';
      document.getElementById('discountPercentBtn').style.background = '#3498db';
      this.state.discountInput = '';
      document.getElementById('discountDisplay').textContent = '$0.00';
    });
    
    document.getElementById('discountPercentBtn').addEventListener('click', () => {
      this.state.discountType = 'percent';
      document.getElementById('discountPercentBtn').style.background = '#27ae60';
      document.getElementById('discountDollarBtn').style.background = '#3498db';
      this.state.discountInput = '';
      document.getElementById('discountDisplay').textContent = '0%';
    });
  } else {
    this.state.discountType = 'dollar';
    document.getElementById('discountDollarBtn').style.background = '#27ae60';
    document.getElementById('discountPercentBtn').style.background = '#3498db';
  }
  
  this.showModal('discountModal');
};

POS.handleDiscountInput = function(val) {
  if (val === 'C') {
    this.state.discountInput = '';
  } else {
    this.state.discountInput += val;
  }
  
  if (this.state.discountType === 'percent') {
    document.getElementById('discountDisplay').textContent = (this.state.discountInput || '0') + '%';
  } else {
    document.getElementById('discountDisplay').textContent = '$' + (this.state.discountInput || '0.00');
  }
};

POS.applyDiscount = function() {
  const code = document.getElementById('managerCode').value;
  if (code !== this.state.managerCode) {
    this.showMessageModal('Invalid Manager Code', 'The manager code you entered is incorrect. Please try again.');
    return;
  }

  const amount = parseFloat(this.state.discountInput) || 0;
  
  if (this.state.discountType === 'percent') {
    this.state.discountPercent = amount;
    this.state.discountAmount = 0;
    const subtotal = this.state.currentOrder.reduce((sum, item) => sum + item.price, 0);
    const discountValue = subtotal * (amount / 100);
    this.showMessageModal('Discount Applied', amount.toFixed(1) + '% discount ($' + discountValue.toFixed(2) + ') has been applied to the order.');
  } else {
    this.state.discountAmount = amount;
    this.state.discountPercent = 0;
    this.showMessageModal('Discount Applied', 'Discount of $' + amount.toFixed(2) + ' has been applied to the order.');
  }
  
  this.updateOrderDisplay();
  this.closeModal('discountModal');
};

POS.showPayment = function() {
  if (this.state.currentOrder.length === 0) {
    this.showMessageModal('Empty Order', 'Please add items to the order before proceeding to payment.');
    return;
  }

  const subtotal = this.state.currentOrder.reduce((sum, item) => sum + item.price, 0);
  let discountAmount = this.state.discountAmount;
  if (this.state.discountPercent > 0) {
    discountAmount = subtotal * (this.state.discountPercent / 100);
  }
  const total = Math.max(0, subtotal - discountAmount);
  
  document.getElementById('paymentTotal').textContent = `$${total.toFixed(2)}`;
  this.state.paymentInput = '';
  document.getElementById('receivedDisplay').textContent = '$0.00';
  document.getElementById('changeArea').innerHTML = '';
  this.showModal('paymentModal');
};

POS.handlePaymentInput = function(val) {
  if (val === 'C') {
    this.state.paymentInput = '';
  } else {
    this.state.paymentInput += val;
  }
  const amount = parseFloat(this.state.paymentInput) || 0;
  document.getElementById('receivedDisplay').textContent = '$' + amount.toFixed(2);
  this.calculateChange();
};

POS.addCurrency = function(amount) {
  const current = parseFloat(this.state.paymentInput) || 0;
  this.state.paymentInput = (current + amount).toString();
  document.getElementById('receivedDisplay').textContent = '$' + (current + amount).toFixed(2);
  this.calculateChange();
};

POS.calculateChange = function() {
  const total = parseFloat(document.getElementById('paymentTotal').textContent.replace('$', ''));
  const received = parseFloat(this.state.paymentInput) || 0;
  const change = received - total;

  if (change >= 0) {
    document.getElementById('changeArea').innerHTML = `
      <div class="change-display">Change: $${change.toFixed(2)}</div>
    `;
  } else {
    document.getElementById('changeArea').innerHTML = '';
  }
};

POS.showDrawerModal = function() {
  const total = parseFloat(document.getElementById('paymentTotal').textContent.replace('$', ''));
  const received = parseFloat(this.state.paymentInput) || 0;

  if (received < total) {
    this.showMessageModal('Insufficient Payment', 'Payment of $' + received.toFixed(2) + ' is less than the total of $' + total.toFixed(2) + '. Please collect the full amount.');
    return;
  }

  this.closeModal('paymentModal');
  this.showModal('drawerModal');
  console.log('🔔 DRAWER OPEN SIGNAL - Amount: $' + total.toFixed(2));
};

POS.completeSale = function(isPaid) {
  if (isPaid) {
    const subtotal = this.state.currentOrder.reduce((sum, item) => sum + item.price, 0);
    let discountAmount = this.state.discountAmount;
    if (this.state.discountPercent > 0) {
      discountAmount = subtotal * (this.state.discountPercent / 100);
    }
    const total = Math.max(0, subtotal - discountAmount);
    
    const orderData = {
      id: this.state.orderCounter,
      items: [...this.state.currentOrder],
      subtotal: subtotal,
      discount: discountAmount,
      discountPercent: this.state.discountPercent,
      total: total,
      timestamp: new Date().toLocaleString(),
      paid: true
    };
    
    this.state.completedOrders.push(orderData);
    this.state.currentOrder = [];
    this.state.discountAmount = 0;
    this.state.discountPercent = 0;
    this.state.orderCounter++;
    this.updateOrderDisplay();
    this.closeModal('drawerModal');
    this.showMessageModal('Payment Complete', 'Order #' + orderData.id + ' has been completed successfully!');
  } else {
    this.closeModal('drawerModal');
    this.showModal('paymentModal');
  }
};