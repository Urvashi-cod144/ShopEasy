
import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Link
} from 'react-router-dom';

import './index.css';

import ProductCard from './components/ProductCard';
import Cart from './pages/Cart';
import ProductDetails from './pages/ProductDetails';
import Register from './pages/Register';
import Login from './pages/Login';
import authService from './services/authService';
import ProtectedRoute from './components/ProtectedRoute';
import Profile from './pages/Profile';
import Admin from './pages/Admin';  
import productService from './services/productService';
import MyOrders from './pages/MyOrders';
import AdminOrders from './pages/AdminOrders';

function App() {
  const [cart, setCart] = useState([]);

  const [products, setProducts] = useState([]);

const [productsLoading, setProductsLoading] = useState(true);

const [productsError, setProductsError] = useState('');

const [user, setUser] = useState(null);

const [authLoading, setAuthLoading] = useState(true);

// Restore login session after page refresh
useEffect(() => {
  let isMounted = true;

  const restoreSession = async () => {
    const token = localStorage.getItem('shopkartToken');

    if (!token) {
      if (isMounted) {
        setAuthLoading(false);
      }
      return;
    }

    try {
      const data = await authService.getMe(token);

      if (isMounted) {
        setUser(data.user);

        localStorage.setItem(
          'shopkartUser',
          JSON.stringify(data.user)
        );
      }

    } catch (error) {
      authService.logout();

      if (isMounted) {
        setUser(null);
      }

    } finally {
      if (isMounted) {
        setAuthLoading(false);
      }
    }
  };

  restoreSession();

  return () => {
    isMounted = false;
  };
}, []);

useEffect(() => {
  let isMounted = true;

  const fetchProducts = async () => {
    try {
      setProductsLoading(true);
      setProductsError('');

      const data = await productService.getProducts();
      console.log('PRODUCTS FROM MONGODB:', data.products);

      if (isMounted) {
        setProducts(data.products || []);
      }

    } catch (error) {
      console.error('Fetch Products Error:', error);

      if (isMounted) {
        setProductsError(
          error.response?.data?.message ||
          'Unable to load products.'
        );
      }

    } finally {
      if (isMounted) {
        setProductsLoading(false);
      }
    }
  };

  fetchProducts();

  return () => {
    isMounted = false;
  };
}, []);

// Update user after successful login or registration
const handleAuthSuccess = (userData) => {
  setUser(userData);
};

// Logout
const handleLogout = () => {
  authService.logout();
  setUser(null);
};


  // Search and Category States
  const [searchTerm, setSearchTerm] = useState('');

  const [selectedCategory, setSelectedCategory] = useState('All');

  
const categoryNames = {
  '6b01cb3840fecc73ebe474f0': 'Home & Kitchen',
  '6b01cb3840fecc73ebe474ee': 'Electronics',
  '6b01cb3840fecc73ebe474f1': 'Beauty & Personal Care',
  '6b01cb3840fecc73ebe474ef': 'Fashion',
  '6b01cb3840fecc73ebe474f2': 'Sports & Outdoors'
};

const getCategoryName = (category) => {
  return categoryNames[category] || category;
};

const categories = [
  'All',
  ...new Set(
    products.map((product) => getCategoryName(product.category))
  )
];

  console.log(
  'CATEGORY VALUES:',
  products.map((product) => product.category)
);

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(searchTerm.trim().toLowerCase());

    const matchesCategory =
      selectedCategory === 'All' ||
    getCategoryName(product.category) === selectedCategory

    return matchesSearch && matchesCategory;
  });

 

  // Add product to cart
  const addToCart = (product) => {
    setCart((previousCart) => {
      const existingProduct = previousCart.find(
        (item) => item.id === product.id
      );

      if (existingProduct) {
        return previousCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previousCart, { ...product, quantity: 1 }];
    });

    alert('Product added to cart!');
  };

  // Remove product from cart
  const removeFromCart = (id) => {
    setCart((previousCart) =>
      previousCart.filter((item) => item.id !== id)
    );
  };

  // Increase or decrease quantity
  const updateQuantity = (id, change) => {
    setCart((previousCart) =>
      previousCart
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  // Calculate cart quantity
  const totalItems = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );


// Update products after successful order
const handleOrderPlaced = (orderedCart) => {
  setProducts((previousProducts) =>
    previousProducts.map((product) => {
      const orderedItem = orderedCart.find(
        (item) => String(item.id) === String(product.id)
      );

      if (!orderedItem) {
        return product;
      }

      return {
        ...product,
        stock: Math.max(
          0,
          Number(product.stock) - orderedItem.quantity
        )
      };
    })
  );

  setCart([]);
};


  return (
    <BrowserRouter>
      <div className="app">

        <nav className="navbar">
          <h2>ShopEasy</h2>

          <div className="nav-links">
            <Link to="/">Home</Link>
            <a href="/#products">Products</a>
            <a href="/#products">Categories</a>
            <a href="/#products">Contact</a>
          </div>

          
<div className="nav-actions">

  {user ? (
    <>
      <span className="welcome-user">
        Hi, {user.name}
      </span>

      {user.role === 'admin' && (
  <Link to="/admin" className="auth-link">
    Admin Dashboard
  </Link>
)}
{user.role === 'admin' && (
  <Link to="/admin-orders" className="auth-link">
    Manage Orders
  </Link>
)}
      <Link to="/profile" className="auth-link">
        My Account
      </Link>

      <Link to="/my-orders" className="auth-link">
  My Orders
</Link>

      <button
        onClick={handleLogout}
        className="logout-btn"
      >
        Logout
      </button>
    </>
  ) : (
    <>
      <Link to="/login" className="auth-link">
        Login
      </Link>

      <Link to="/register" className="auth-link">
        Register
      </Link>
    </>
  )}

  <Link to="/cart" className="cart-btn">
    Cart ({totalItems})
  </Link>

</div>

        </nav>

        <Routes>

          <Route
            path="/"
            element={
              <>
                <section className="hero">
                  <div>
                    <h1>Discover Your Style</h1>

                    <p>
                      Shop the latest trends at amazing prices.
                      Find everything you need in one place.
                    </p>

                    <button className="shop-btn">
                      Shop Now
                    </button>
                  </div>
                </section>

                
<section className="products" id="products">

  <h2>Featured Products</h2>
  <p>Explore our latest collection.</p>

  {/* Search Bar */}

  <div className="search-container">
    <input
      type="text"
      placeholder="Search products..."
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
    />
  </div>

  {/* Category Filters */}

  <div className="category-filters">

    {categories.map((category) => (
      <button
        key={category}
        className={
          selectedCategory === category
            ? 'category-btn active'
            : 'category-btn'
        }
        onClick={() => setSelectedCategory(category)}
      >
        {category}
      </button>
    ))}

  </div>

  {/* Product Cards */}

  <div className="product-grid">

{productsLoading ? (
  <p>Loading products...</p>
) : productsError ? (
  <p>{productsError}</p>
) : filteredProducts.length > 0 ? (
  filteredProducts.map((product) => (
    <ProductCard
      key={product.id}
      product={product}
      addToCart={addToCart}
    />
  ))
) : (
  <p className="no-products">
    No products found!
  </p>
)}


  </div>

</section>

              </>
            }
          />

         
<Route
  path="/cart"
  element={
    <Cart
      cart={cart}
      removeFromCart={removeFromCart}
      updateQuantity={updateQuantity}
      user={user}
      onOrderPlaced={handleOrderPlaced}
    />
  }
/>

          <Route
  path="/product/:id"
  element={
    <ProductDetails
      products={products}
      addToCart={addToCart}
    />
  }
/>

<Route
  path="/register"
  element={
    <Register onAuthSuccess={handleAuthSuccess} />
  }
/>

<Route
  path="/login"
  element={
    <Login onAuthSuccess={handleAuthSuccess} />
  }
/>

<Route
  path="/profile"
  element={
    <ProtectedRoute
      user={user}
      isLoading={authLoading}
    >
      <Profile user={user} />
    </ProtectedRoute>
  }
/>
<Route
  path="/my-orders"
  element={
    <ProtectedRoute
      user={user}
      isLoading={authLoading}
    >
      <MyOrders />
    </ProtectedRoute>
  }
/>
<Route
  path="/admin"
  element={
    <ProtectedRoute
      user={user}
      isLoading={authLoading}
      requiredRole="admin"
    >
      <Admin />
    </ProtectedRoute>
  }
/>
<Route
  path="/admin-orders"
  element={
    <ProtectedRoute
      user={user}
      isLoading={authLoading}
      requiredRole="admin"
    >
      <AdminOrders />
    </ProtectedRoute>
  }
/>

        </Routes>

      </div>
    </BrowserRouter>
  );
}

export default App;
