const POS = {
  state: {
    items: [
      {id: 1, name: 'Coffee', price: 3.50},
      {id: 2, name: 'Tea', price: 2.50},
      {id: 3, name: 'Sandwich', price: 7.99},
      {id: 4, name: 'Salad', price: 8.99},
      {id: 5, name: 'Cookie', price: 2.00},
      {id: 6, name: 'Muffin', price: 3.00}
    ],
    currentOrder: [],
    discountAmount: 0,
    discountPercent: 0,
    completedOrders: [],
    orderCounter: 1,
    lockCode: '1234',
    managerCode: '9999',
    lockInput: '',
    discountInput: '',
    paymentInput: '',
    lockScreenState: 'locked'
  },

  init() {
    this.renderItems();
    this.updateOrderDisplay();
    this.setupEventListeners();
    this.createNumpad('lockNumpad', this.handleLockInput.bind(this), true);
    this.createNumpad('discountNumpad', this.handleDiscountInput.bind(this), false);
    this.createNumpad('paymentNumpad', this.handlePaymentInput.bind(this), false);
    this.createCurrencyButtons();
    this.setupMobilePaymentBar();
  },

  setupEventListeners() {
    document.getElementById('setupBtn').addEventListener('click', () => this.showSetup());
    document.getElementById('completedBtn').addEventListener('click', () => this.showCompleted());
    document.getElementById('lockBtn').addEventListener('click', () => this.lockSystem());
    document.getElementById('clearBtn').addEventListener('click', () => this.clearOrder());
    document.getElementById('payBtn').addEventListener('click', () => this.showPayment());
    
    document.getElementById('addItemBtn').addEventListener('click', () => this.addItem());
    document.getElementById('closeSetupBtn').addEventListener('click', () => this.closeModal('setupModal'));
    
    document.getElementById('discountBtn').addEventListener('click', () => this.showDiscount());
    document.getElementById('applyDiscountBtn').addEventListener('click', () => this.applyDiscount());
    document.getElementById('closeDiscountBtn').addEventListener('click', () => this.closeModal('discountModal'));
    
    document.getElementById('completePaymentBtn').addEventListener('click', () => this.showDrawerModal());
    document.getElementById('closePaymentBtn').addEventListener('click', () => this.closeModal('paymentModal'));
    
    document.getElementById('paidYesBtn').addEventListener('click', () => this.completeSale(true));
    document.getElementById('paidNoBtn').addEventListener('click', () => this.completeSale(false));
    
    document.getElementById('closeCompletedBtn').addEventListener('click', () => this.closeModal('completedModal'));
    document.getElementById('closeOrderDetailBtn').addEventListener('click', () => {
      this.closeModal('orderDetailModal');
      this.showModal('completedModal');
    });

    const mobileToggle = document.getElementById('mobileToggle');
    const itemsPanel = document.getElementById('itemsPanel');
    const orderPanel = document.getElementById('orderPanel');
    const toggleIcon = document.getElementById('toggleIcon');
    
    let showingOrder = true;
    mobileToggle.addEventListener('click', () => {
      showingOrder = !showingOrder;
      if (showingOrder) {
        itemsPanel.classList.add('hidden');
        orderPanel.classList.remove('hidden');
        toggleIcon.textContent = '🛒';
      } else {
        itemsPanel.classList.remove('hidden');
        orderPanel.classList.add('hidden');
        toggleIcon.textContent = '📋';
      }
    });
  },

  setupMobilePaymentBar() {
    if (window.innerWidth <= 768) {
      const existingBar = document.getElementById('paymentBar');
      if (!existingBar) {
        const bar = document.createElement('div');
        bar.id = 'paymentBar';
        bar.className = 'payment-bar';
        bar.innerHTML = `
          <div class="payment-bar-content">
            <div>
              <div class="payment-bar-label">TOTAL</div>
              <div class="payment-bar-total" id="mobileTotal">$0.00</div>
            </div>
            <button class="btn btn-pay" style="padding: 15px 30px; margin: 0;">PAY</button>
          </div>
        `;
        document.body.appendChild(bar);
        
        bar.querySelector('.btn-pay').addEventListener('click', () => this.showPayment());
      }
    }
  },

  showMobileNotification(text) {
    if (window.innerWidth > 768) return;
    
    let notification = document.getElementById('mobileNotification');
    if (!notification) {
      notification = document.createElement('div');
      notification.id = 'mobileNotification';
      notification.className = 'mobile-notification';
      document.body.appendChild(notification);
    }
    
    notification.textContent = text;
    notification.classList.add('show');
    
    setTimeout(() => {
      notification.classList.remove('show');
    }, 1500);
  },

  renderItems() {
    const grid = document.getElementById('itemsGrid');
    grid.innerHTML = '';
    this.state.items.forEach(item => {
      const tile = document.createElement('div');
      tile.className = 'item-tile';
      tile.innerHTML = `
        <div class="item-name">${item.name}</div>
        <div class="item-price">$${item.price.toFixed(2)}</div>
      `;
      tile.addEventListener('click', () => {
        this.addToOrder(item.id);
        this.showMobileNotification('ADDED');
      });
      grid.appendChild(tile);
    });
  },

  updateOrderDisplay() {
    const orderDiv = document.getElementById('orderItems');
    
    if (this.state.currentOrder.length === 0) {
      orderDiv.innerHTML = '<p style="text-align: center; color: #999; padding: 40px;">Tap items to add to order</p>';
      const paymentBar = document.getElementById('paymentBar');
      if (paymentBar) {
        paymentBar.classList.remove('visible');
      }
    } else {
      orderDiv.innerHTML = '';
      
      const grouped = {};
      this.state.currentOrder.forEach(item => {
        if (!grouped[item.id]) {
          grouped[item.id] = { ...item, quantity: 0, orderItemIds: [] };
        }
        grouped[item.id].quantity++;
        grouped[item.id].orderItemIds.push(item.orderItemId);
      });

      Object.values(grouped).forEach(item => {
        const orderItem = document.createElement('div');
        orderItem.className = 'order-item';
        const totalPrice = item.price * item.quantity;
        orderItem.innerHTML = `
          <div class="order-item-info">
            <div class="order-item-name">${item.name}</div>
            <div class="order-item-details">
              ${item.quantity > 1 ? `<span class="order-item-qty">x${item.quantity}</span>` : ''}
              <span class="order-item-price">$${totalPrice.toFixed(2)}</span>
            </div>
          </div>
        `;
        orderItem.addEventListener('click', () => this.removeOneFromOrder(item.orderItemIds[0]));
        orderDiv.appendChild(orderItem);
      });

      const paymentBar = document.getElementById('paymentBar');
      if (paymentBar) {
        paymentBar.classList.add('visible');
      }
    }

    const subtotal = this.state.currentOrder.reduce((sum, item) => sum + item.price, 0);
    let discountAmount = this.state.discountAmount;
    if (this.state.discountPercent > 0) {
      discountAmount = subtotal * (this.state.discountPercent / 100);
    }
    const total = Math.max(0, subtotal - discountAmount);

    document.getElementById('subtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('discount').textContent = `$${discountAmount.toFixed(2)}`;
    document.getElementById('total').textContent = `$${total.toFixed(2)}`;
    
    const orderHeader = document.querySelector('.order-header h2');
    if (orderHeader) {
      orderHeader.textContent = `Order #${this.state.orderCounter}`;
    }

    const mobileTotal = document.getElementById('mobileTotal');
    if (mobileTotal) {
      mobileTotal.textContent = `$${total.toFixed(2)}`;
    }
  },

  showModal(modalId) {
    document.getElementById(modalId).classList.add('active');
  },

  closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
  },

  showMessageModal(title, message) {
    const existingModal = document.getElementById('messageModal');
    if (existingModal) {
      existingModal.remove();
    }

    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.id = 'messageModal';
    modal.innerHTML = `
      <div class="modal-content" style="max-width: 400px;">
        <div class="modal-header">${title}</div>
        <p style="text-align: center; padding: 20px; font-size: 16px;">${message}</p>
        <button class="btn btn-primary" style="width: 100%;">OK</button>
      </div>
    `;
    
    document.body.appendChild(modal);
    modal.querySelector('.btn').addEventListener('click', () => {
      modal.remove();
    });
  },

  createNumpad(containerId, callback, hasOkButton) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    const buttons = ['1','2','3','4','5','6','7','8','9','.','0','C'];
    buttons.forEach(btn => {
      const button = document.createElement('button');
      button.className = 'numpad-btn';
      button.textContent = btn;
      button.addEventListener('click', () => callback(btn));
      container.appendChild(button);
    });

    if (hasOkButton) {
      const lastBtn = container.querySelector('.numpad-btn:last-child');
      lastBtn.remove();
      
      const clearBtn = document.createElement('button');
      clearBtn.className = 'numpad-btn';
      clearBtn.textContent = 'C';
      clearBtn.addEventListener('click', () => callback('C'));
      
      const okBtn = document.createElement('button');
      okBtn.className = 'numpad-btn ok wide';
      okBtn.textContent = '✓ OK';
      okBtn.addEventListener('click', () => callback('OK'));
      
      container.appendChild(clearBtn);
      container.appendChild(okBtn);
    }
  },

  createCurrencyButtons() {
    const container = document.getElementById('currencyGrid');
    container.innerHTML = '';
    [1, 5, 10, 20, 50, 100].forEach(amount => {
      const button = document.createElement('button');
      button.className = 'currency-btn';
      button.textContent = `$${amount}`;
      button.addEventListener('click', () => this.addCurrency(amount));
      container.appendChild(button);
    });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  POS.init();
});