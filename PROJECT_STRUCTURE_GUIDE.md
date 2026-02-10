# Project Structure Guide - Service Center Management System

## 📁 **Recommended Folder Structure**

### **Backend Structure (Node.js + Express + Sequelize)**

```
service-center-backend/
├── config/
│   └── database.js          # Sequelize connection to MySQL
├── models/
│   ├── index.js            # Sequelize models initialization
│   ├── Staff.js            # Staff model (employees)
│   ├── User.js             # User model (customers)
│   ├── Service.js          # Service model
│   ├── Stock.js            # Stock model
│   └── Invoice.js          # Invoice model
├── routes/
│   ├── auth.routes.js      # Login, register routes
│   ├── users.routes.js     # Customer CRUD routes
│   ├── services.routes.js  # Service CRUD routes
│   ├── stock.routes.js     # Stock CRUD routes
│   ├── invoices.routes.js  # Invoice routes
│   └── dashboard.routes.js # Dashboard stats route
├── controllers/
│   ├── auth.controller.js
│   ├── users.controller.js
│   ├── services.controller.js
│   ├── stock.controller.js
│   ├── invoices.controller.js
│   └── dashboard.controller.js
├── middleware/
│   ├── auth.middleware.js  # JWT verification
│   └── role.middleware.js  # Role-based access control
├── utils/
│   ├── jwt.js              # JWT token generation/verification
│   └── validators.js       # Input validation functions
├── .env                    # Environment variables
├── .gitignore
├── package.json
└── server.js               # Entry point (Express app)
```

### **Frontend Structure (React.js)**

```
service-center-frontend/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── Layout/
│   │   │   ├── Layout.jsx      # Main layout wrapper
│   │   │   ├── Sidebar.jsx     # Navigation sidebar
│   │   │   └── Navbar.jsx      # Top navbar
│   │   ├── common/
│   │   │   ├── Button.jsx
│   │   │   ├── Input.jsx
│   │   │   ├── Table.jsx
│   │   │   ├── Modal.jsx
│   │   │   └── Loading.jsx
│   │   └── charts/
│   │       └── RevenueChart.jsx
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Customers/
│   │   │   ├── CustomersList.jsx
│   │   │   └── CustomerForm.jsx
│   │   ├── Services/
│   │   │   ├── ServicesList.jsx
│   │   │   └── ServiceForm.jsx
│   │   ├── Stock/
│   │   │   ├── StockList.jsx
│   │   │   └── StockForm.jsx
│   │   ├── Invoices/
│   │   │   ├── InvoicesList.jsx
│   │   │   └── InvoiceView.jsx
│   │   └── Reports.jsx
│   ├── services/
│   │   ├── api.js            # Axios instance with base URL
│   │   ├── auth.service.js  # Login, register API calls
│   │   ├── users.service.js # Customer API calls
│   │   ├── services.service.js
│   │   ├── stock.service.js
│   │   └── invoices.service.js
│   ├── utils/
│   │   ├── auth.js          # Token management, check if logged in
│   │   └── constants.js     # Constants (roles, statuses, etc.)
│   ├── App.js               # Main app component with routes
│   └── index.js             # Entry point
├── package.json
└── .env                     # Frontend environment variables
```

---

## 🔄 **How Data Flows in Your Application**

### **Example: Creating a New Customer**

```
1. USER ACTION (Frontend)
   └─> User fills form and clicks "Add Customer"
       │
       ▼
2. FRONTEND (React)
   └─> CustomerForm.jsx
       ├─> Validates form data
       ├─> Calls: usersService.createCustomer(data)
       │   └─> Makes POST request to: http://localhost:5000/api/users
       │
       ▼
3. NETWORK REQUEST
   └─> HTTP POST Request
       Headers: {
         Authorization: "Bearer <JWT_TOKEN>",
         Content-Type: "application/json"
       }
       Body: {
         name: "John Doe",
         email: "john@example.com",
         phone: "1234567890",
         vehicle_number: "ABC123",
         vehicle_model: "Honda City"
       }
       │
       ▼
4. BACKEND (Node.js/Express)
   └─> server.js receives request
       ├─> Routes to: routes/users.routes.js
       ├─> Middleware: auth.middleware.js (verifies JWT token)
       ├─> Calls: controllers/users.controller.js → createUser()
       │   ├─> Validates input data
       │   ├─> Checks if email already exists
       │   ├─> Creates new record using: models/User.js
       │   │   └─> Sequelize saves to MySQL database
       │   └─> Returns: { success: true, user: {...} }
       │
       ▼
5. DATABASE (MySQL)
   └─> INSERT INTO users (name, email, phone, ...) VALUES (...)
       └─> Returns new user record with ID
       │
       ▼
6. BACKEND RESPONSE
   └─> Sends JSON response:
       {
         success: true,
         user: {
           id: 1,
           name: "John Doe",
           email: "john@example.com",
           ...
         }
       }
       │
       ▼
7. FRONTEND RECEIVES RESPONSE
   └─> usersService.createCustomer() receives response
       ├─> If success: Show success message, refresh customer list
       └─> If error: Show error message to user
```

---

## 🗄️ **Database Relationships (MySQL Tables)**

### **Table Relationships Diagram**

```
┌─────────────┐
│   staff     │ (Employees who use the system)
│─────────────│
│ id (PK)     │
│ name        │
│ email       │
│ password    │
│ role        │
│ mobile      │
│ is_active   │
└─────────────┘
      │
      │ (1) created_by
      │
      ▼
┌─────────────┐
│  services   │ (Vehicle services)
│─────────────│
│ id (PK)     │
│ user_id (FK)│──────┐
│ service_date│      │
│ service_type│      │
│ labour_charge│     │
│ parts_charge│      │
│ amount_paid │      │
│ next_due_date│     │
│ created_by (FK)────┘
└─────────────┘
      │
      │ (1)
      │
      ▼
┌─────────────┐
│  invoices   │ (Bills generated from services)
│─────────────│
│ id (PK)     │
│ service_id (FK)────┐
│ invoice_number     │
│ total_amount       │
│ gst_amount         │
│ status             │
└─────────────┘

┌─────────────┐
│   users     │ (Customers)
│─────────────│
│ id (PK)     │
│ name        │
│ email       │
│ phone       │
│ vehicle_number│
│ vehicle_model│
│ address     │
└─────────────┘
      ▲
      │ (Many)
      │
      └──────────┐
                 │
         ┌─────────────┐
         │  services   │
         └─────────────┘

┌─────────────┐
│    stock    │ (Inventory - independent table)
│─────────────│
│ id (PK)     │
│ name        │
│ category    │
│ quantity    │
│ unit_price  │
│ min_stock_level│
└─────────────┘
```

### **Key Relationships:**
- **User (1) ──< Services (Many)**: One customer can have many services
- **Staff (1) ──< Services (Many)**: One staff member creates many services
- **Service (1) ──< Invoice (1)**: One service generates one invoice
- **Stock**: Independent table (no foreign keys)

---

## 🔐 **Authentication Flow**

```
1. USER LOGS IN
   └─> Frontend: Login.jsx
       ├─> User enters email & password
       ├─> Calls: POST /api/auth/login
       │
       ▼
2. BACKEND VERIFIES
   └─> auth.controller.js
       ├─> Find staff by email in database
       ├─> Compare password (using bcrypt)
       ├─> If correct: Generate JWT token
       └─> Return: { token: "eyJhbGc...", user: {...} }
       │
       ▼
3. FRONTEND STORES TOKEN
   └─> Save token in localStorage
       └─> Redirect to Dashboard
       │
       ▼
4. SUBSEQUENT REQUESTS
   └─> Every API call includes:
       Headers: {
         Authorization: "Bearer <STORED_TOKEN>"
       }
       │
       ▼
5. BACKEND VERIFIES TOKEN
   └─> auth.middleware.js
       ├─> Extract token from header
       ├─> Verify token signature
       ├─> If valid: Allow request
       └─> If invalid: Return 401 Unauthorized
```

---

## 📊 **Feature Development Order (Recommended)**

### **Phase 1: Foundation**
1. ✅ Backend setup (Express server)
2. ✅ Database setup (MySQL + Sequelize)
3. ✅ Staff model & table
4. ✅ Login API
5. ✅ Frontend setup (React)
6. ✅ Login page

### **Phase 2: Core Features**
7. ✅ User (Customer) model & CRUD APIs
8. ✅ Customers page (list, add, edit)
9. ✅ Service model & CRUD APIs
10. ✅ Services page (list, add, edit)
11. ✅ Stock model & CRUD APIs
12. ✅ Stock page (list, add, edit)

### **Phase 3: Business Logic**
13. ✅ Invoice model & APIs
14. ✅ Invoice page (create, view)
15. ✅ Dashboard stats API
16. ✅ Dashboard page with charts

### **Phase 4: Polish**
17. ✅ Role-based access control
18. ✅ Search & filters
19. ✅ Form validation
20. ✅ Error handling
21. ✅ UI improvements

---

## 🛠️ **Key Files Explained**

### **Backend Files:**

**server.js** - Main entry point
```javascript
// Sets up Express app
// Connects to database
// Registers all routes
// Starts server on port 5000
```

**config/database.js** - Database connection
```javascript
// Creates Sequelize instance
// Connects to MySQL database
// Exports connection
```

**models/User.js** - Customer model
```javascript
// Defines User table structure
// Sets up relationships
// Exports model for use in controllers
```

**controllers/users.controller.js** - Business logic
```javascript
// Contains functions:
// - getAllUsers() - Fetch all customers
// - createUser() - Add new customer
// - updateUser() - Edit customer
// - getUserById() - Get single customer
```

**middleware/auth.middleware.js** - Authentication
```javascript
// Verifies JWT token from request header
// Adds user info to request object
// Allows or blocks request
```

### **Frontend Files:**

**App.js** - Main app component
```javascript
// Sets up React Router
// Defines all routes
// Wraps app with Layout component
```

**services/api.js** - API configuration
```javascript
// Creates Axios instance
// Sets base URL: http://localhost:5000
// Adds token to all requests automatically
```

**services/users.service.js** - API calls
```javascript
// Functions that call backend APIs:
// - getUsers() - GET /api/users
// - createUser() - POST /api/users
// - updateUser() - PUT /api/users/:id
```

**utils/auth.js** - Auth helpers
```javascript
// Functions:
// - getToken() - Get token from localStorage
// - setToken() - Save token to localStorage
// - isAuthenticated() - Check if user is logged in
// - logout() - Remove token and redirect
```

---

## 🎯 **Development Workflow**

### **For Each Feature:**

1. **Plan**: What data do you need? What API endpoints?
2. **Backend First**: 
   - Create model (database table)
   - Create routes
   - Create controller functions
   - Test with Postman
3. **Frontend Second**:
   - Create service functions (API calls)
   - Create page component
   - Create form component (if needed)
   - Connect to backend
   - Test in browser
4. **Polish**:
   - Add validation
   - Add error handling
   - Improve UI
   - Test edge cases

---

## 💡 **Quick Tips**

1. **Always test backend APIs with Postman before using in frontend**
2. **Use console.log() to debug (check browser console and Node.js terminal)**
3. **Check database directly (using MySQL Workbench or phpMyAdmin) to verify data**
4. **Start with simple features, then add complexity**
5. **One feature at a time - don't jump around**

---

This structure will help you organize your code and understand how everything connects! 🚀




