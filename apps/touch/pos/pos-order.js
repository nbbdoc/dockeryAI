POS.addToOrder = function(itemId) {
  const item = this.state.items.find(i => i.id === itemId);
  if (item) {
    this.state.currentOrder.push({...item, orderItemId: Date.now() + Math.random()});
    this.updateOrderDisplay();
  }
};

POS.removeOneFromOrder = function(orderItemId) {
  const index = this.state.currentOrder.findIndex(item => item.orderItemId === orderItemId);
  if (index !== -1) {
    this.state.currentOrder.splice(index, 1);
    this.updateOrderDisplay();
  }
};

POS.clearOrder = function() {
  if (this.state.currentOrder.length === 0) {
    return;
  }
  
  const existingModal = document.getElementById('clearConfirmModal');
  if (existingModal) {
    existingModal.remove();
  }

  const modal = document.createElement('div');
  modal.className = 'modal active';
  modal.id = 'clearConfirmModal';
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 400px;">
      <div class="modal-header">
        Clear Order?
        <button class="modal-close-btn" id="closeModal">✕</button>
      </div>
      <p style="text-align: center; padding: 20px; font-size: 16px;">Are you sure you want to clear the current order?</p>
      <button class="btn btn-danger" id="confirmClear" style="width: 100%; padding: 20px; font-size: 18px;">Clear Order</button>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  modal.querySelector('#confirmClear').addEventListener('click', () => {
    this.state.currentOrder = [];
    this.state.discountAmount = 0;
    this.state.discountPercent = 0;
    this.updateOrderDisplay();
    modal.remove();
  });
  
  modal.querySelector('#closeModal').addEventListener('click', () => {
    modal.remove();
  });
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.remove();
    }
  });
};

POS.showSetup = function() {
  this.showModal('setupModal');
  this.updateCurrentItemsList();
};

POS.updateCurrentItemsList = function() {
  const list = document.getElementById('currentItems');
  list.innerHTML = '<h3 style="margin-bottom: 10px;">Current Items:</h3>';
  this.state.items.forEach(item => {
    const itemDiv = document.createElement('div');
    itemDiv.style.cssText = 'display: flex; justify-content: space-between; padding: 8px; background: #f0f0f0; margin-bottom: 5px; border-radius: 4px;';
    itemDiv.innerHTML = `
      <span>${item.name} - $${item.price.toFixed(2)}</span>
      <button style="background: #e74c3c; color: white; border: none; padding: 4px 12px; border-radius: 4px; cursor: pointer;">Delete</button>
    `;
    itemDiv.querySelector('button').addEventListener('click', () => this.deleteItem(item.id));
    list.appendChild(itemDiv);
  });
};

POS.addItem = function() {
  const name = document.getElementById('itemName').value;
  const price = parseFloat(document.getElementById('itemPrice').value);

  if (name && price > 0) {
    this.state.items.push({id: Date.now(), name, price});
    document.getElementById('itemName').value = '';
    document.getElementById('itemPrice').value = '';
    this.renderItems();
    this.updateCurrentItemsList();
  } else {
    this.showMessageModal('Invalid Input', 'Please enter valid item name and price');
  }
};

POS.deleteItem = function(id) {
  const existingModal = document.getElementById('deleteConfirmModal');
  if (existingModal) {
    existingModal.remove();
  }

  const modal = document.createElement('div');
  modal.className = 'modal active';
  modal.id = 'deleteConfirmModal';
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 400px;">
      <div class="modal-header">
        Delete Item?
        <button class="modal-close-btn" id="closeDeleteModal">✕</button>
      </div>
      <p style="text-align: center; padding: 20px; font-size: 16px;">Are you sure you want to delete this item from the menu?</p>
      <button class="btn btn-danger" id="confirmDelete" style="width: 100%; padding: 20px; font-size: 18px;">Delete Item</button>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  modal.querySelector('#confirmDelete').addEventListener('click', () => {
    this.state.items = this.state.items.filter(i => i.id !== id);
    this.renderItems();
    this.updateCurrentItemsList();
    modal.remove();
  });
  
  modal.querySelector('#closeDeleteModal').addEventListener('click', () => {
    modal.remove();
  });
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.remove();
    }
  });
};