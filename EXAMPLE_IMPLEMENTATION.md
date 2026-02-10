# Complete Example: Implementing Customer Management Feature
## Step-by-Step Implementation Guide

This document shows you exactly how to implement the **Customer Management** feature from scratch. Use this as a template for other features!

---

## 🎯 **Goal**: Create a page where you can view, add, and edit customers

---

## **STEP 1: Backend - Database Model (Sequelize)**

### **File: `backend/models/User.js`**

```javascript
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    allowNull: true,
    unique: true
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  vehicle_number: {
    type: DataTypes.STRING,
    allowNull: true
  },
  vehicle_model: {
    type: DataTypes.STRING,
    allowNull: true
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'users',
  timestamps: false // We're using created_at manually
});

module.exports = User;
```

### **File: `backend/models/index.js`**

```javascript
const sequelize = require('../config/database');
const User = require('./User');
const Staff = require('./Staff');
// ... other models

// Define relationships here
// User.hasMany(Service, { foreignKey: 'user_id' });

module.exports = {
  sequelize,
  User,
  Staff,
  // ... other models
};
```

**What to do:**
1. Create these files
2. Run migration: `npx sequelize-cli db:migrate` (or create table manually in MySQL)
3. Test: Insert a test record in MySQL to verify table works

---

## **STEP 2: Backend - Controller (Business Logic)**

### **File: `backend/controllers/users.controller.js`**

```javascript
const { User } = require('../models');

// Get all customers
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      order: [['created_at', 'DESC']]
    });
    
    res.json({
      success: true,
      users: users
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch users'
    });
  }
};

// Get single customer by ID
exports.getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    res.json({
      success: true,
      user: user
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user'
    });
  }
};

// Create new customer
exports.createUser = async (req, res) => {
  try {
    const { name, email, phone, vehicle_number, vehicle_model, address } = req.body;
    
    // Validation
    if (!name || !phone) {
      return res.status(400).json({
        success: false,
        error: 'Name and phone are required'
      });
    }
    
    // Check if phone already exists
    const existingUser = await User.findOne({ where: { phone } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'Phone number already exists'
      });
    }
    
    // Create user
    const user = await User.create({
      name,
      email,
      phone,
      vehicle_number,
      vehicle_model,
      address
    });
    
    res.status(201).json({
      success: true,
      user: user
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create user'
    });
  }
};

// Update customer
exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, vehicle_number, vehicle_model, address } = req.body;
    
    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // Update user
    await user.update({
      name,
      email,
      phone,
      vehicle_number,
      vehicle_model,
      address
    });
    
    res.json({
      success: true,
      user: user
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user'
    });
  }
};
```

**What to do:**
1. Create this file
2. Test each function mentally: What should it do? What errors can happen?

---

## **STEP 3: Backend - Routes (API Endpoints)**

### **File: `backend/routes/users.routes.js`**

```javascript
const express = require('express');
const router = express.Router();
const usersController = require('../controllers/users.controller');
const { authenticate } = require('../middleware/auth.middleware');

// All routes require authentication
router.use(authenticate);

// GET /api/users - Get all customers
router.get('/', usersController.getAllUsers);

// GET /api/users/:id - Get single customer
router.get('/:id', usersController.getUserById);

// POST /api/users - Create new customer
router.post('/', usersController.createUser);

// PUT /api/users/:id - Update customer
router.put('/:id', usersController.updateUser);

module.exports = router;
```

### **File: `backend/server.js`** (Add this route)

```javascript
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/users.routes')); // Add this line
// ... other routes

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

**What to do:**
1. Create routes file
2. Register route in server.js
3. Test with Postman:
   - GET http://localhost:5000/api/users (with auth token)
   - POST http://localhost:5000/api/users (with auth token and body)

---

## **STEP 4: Frontend - API Service (HTTP Calls)**

### **File: `frontend/src/services/api.js`**

```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
```

### **File: `frontend/src/services/users.service.js`**

```javascript
import api from './api';

export const usersService = {
  // Get all customers
  getUsers: async () => {
    const response = await api.get('/users');
    return response.data;
  },

  // Get single customer
  getUserById: async (id) => {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },

  // Create new customer
  createUser: async (userData) => {
    const response = await api.post('/users', userData);
    return response.data;
  },

  // Update customer
  updateUser: async (id, userData) => {
    const response = await api.put(`/users/${id}`, userData);
    return response.data;
  }
};
```

**What to do:**
1. Create these files
2. Test: Open browser console, try calling `usersService.getUsers()` (after login)

---

## **STEP 5: Frontend - Page Component (List View)**

### **File: `frontend/src/pages/Customers/CustomersList.jsx`**

```javascript
import React, { useState, useEffect } from 'react';
import { usersService } from '../../services/users.service';

const CustomersList = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch customers when component loads
  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const response = await usersService.getUsers();
      setCustomers(response.users);
      setError(null);
    } catch (err) {
      setError('Failed to load customers');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error: {error}</div>;
  }

  return (
    <div>
      <h1>Customers</h1>
      <button onClick={() => {/* Open add form */}}>Add Customer</button>
      
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Phone</th>
            <th>Email</th>
            <th>Vehicle Number</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {customers.map(customer => (
            <tr key={customer.id}>
              <td>{customer.id}</td>
              <td>{customer.name}</td>
              <td>{customer.phone}</td>
              <td>{customer.email || '-'}</td>
              <td>{customer.vehicle_number || '-'}</td>
              <td>
                <button onClick={() => {/* Edit customer */}}>Edit</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default CustomersList;
```

**What to do:**
1. Create this file
2. Add route in App.js: `<Route path="/customers" element={<CustomersList />} />`
3. Test: Navigate to /customers page, should see list

---

## **STEP 6: Frontend - Form Component (Add/Edit)**

### **File: `frontend/src/pages/Customers/CustomerForm.jsx`**

```javascript
import React, { useState, useEffect } from 'react';
import { usersService } from '../../services/users.service';

const CustomerForm = ({ customerId, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    vehicle_number: '',
    vehicle_model: '',
    address: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // If editing, load customer data
  useEffect(() => {
    if (customerId) {
      fetchCustomer();
    }
  }, [customerId]);

  const fetchCustomer = async () => {
    try {
      const response = await usersService.getUserById(customerId);
      setFormData(response.user);
    } catch (err) {
      setError('Failed to load customer');
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (customerId) {
        // Update existing customer
        await usersService.updateUser(customerId, formData);
      } else {
        // Create new customer
        await usersService.createUser(formData);
      }
      
      onSuccess(); // Refresh list
      onClose(); // Close form
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save customer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal">
      <h2>{customerId ? 'Edit Customer' : 'Add Customer'}</h2>
      
      {error && <div className="error">{error}</div>}
      
      <form onSubmit={handleSubmit}>
        <div>
          <label>Name *</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label>Phone *</label>
          <input
            type="text"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label>Email</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
          />
        </div>

        <div>
          <label>Vehicle Number</label>
          <input
            type="text"
            name="vehicle_number"
            value={formData.vehicle_number}
            onChange={handleChange}
          />
        </div>

        <div>
          <label>Vehicle Model</label>
          <input
            type="text"
            name="vehicle_model"
            value={formData.vehicle_model}
            onChange={handleChange}
          />
        </div>

        <div>
          <label>Address</label>
          <textarea
            name="address"
            value={formData.address}
            onChange={handleChange}
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Saving...' : 'Save'}
        </button>
        <button type="button" onClick={onClose}>Cancel</button>
      </form>
    </div>
  );
};

export default CustomerForm;
```

**What to do:**
1. Create this file
2. Update CustomersList.jsx to use this form:
   ```javascript
   const [showForm, setShowForm] = useState(false);
   const [editingCustomer, setEditingCustomer] = useState(null);
   
   // In JSX:
   {showForm && (
     <CustomerForm
       customerId={editingCustomer?.id}
       onClose={() => {
         setShowForm(false);
         setEditingCustomer(null);
       }}
       onSuccess={() => {
         fetchCustomers(); // Refresh list
       }}
     />
   )}
   ```
3. Test: Click "Add Customer", fill form, submit, verify it appears in list

---

## **STEP 7: Connect Everything**

### **File: `frontend/src/App.js`**

```javascript
import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CustomersList from './pages/Customers/CustomersList';
// ... other imports

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/customers" element={<CustomersList />} />
        {/* ... other routes */}
      </Routes>
    </BrowserRouter>
  );
}

export default App;
```

---

## ✅ **Testing Checklist**

- [ ] Backend: Can create customer via Postman
- [ ] Backend: Can get all customers via Postman
- [ ] Backend: Can update customer via Postman
- [ ] Frontend: Can see customers list after login
- [ ] Frontend: Can add new customer
- [ ] Frontend: Can edit existing customer
- [ ] Frontend: Shows error if phone already exists
- [ ] Frontend: Form validation works (required fields)
- [ ] Database: Customer data is saved correctly in MySQL

---

## 🎯 **What You Learned**

1. **Backend Flow**: Model → Controller → Route → Server
2. **Frontend Flow**: Service → Component → API Call → Update UI
3. **Data Flow**: Frontend → HTTP Request → Backend → Database → Response → Frontend
4. **CRUD Operations**: Create, Read, Update (Delete can be added similarly)

---

## 🔄 **Apply This Pattern to Other Features**

Use the same pattern for:
- **Services**: Service model → Service controller → Service routes → Service pages
- **Stock**: Stock model → Stock controller → Stock routes → Stock pages
- **Invoices**: Invoice model → Invoice controller → Invoice routes → Invoice pages

**The pattern is always the same!** Once you understand this, you can build any feature. 🚀

---

## 💡 **Common Issues & Solutions**

**Issue**: "Cannot GET /api/users"
- **Solution**: Check if route is registered in server.js

**Issue**: "401 Unauthorized"
- **Solution**: Check if token is being sent in request header

**Issue**: "Table doesn't exist"
- **Solution**: Run database migration or create table manually

**Issue**: "CORS error"
- **Solution**: Make sure backend has `app.use(cors())` middleware

**Issue**: "Network error"
- **Solution**: Check if backend server is running on correct port

---

This is the complete pattern! Follow this for every feature. Good luck! 🎉




