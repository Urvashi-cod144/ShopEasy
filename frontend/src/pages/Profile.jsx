
import { Link } from 'react-router-dom';

function Profile({ user }) {
  return (
    <section className="auth-page">

      <div className="auth-form">

        <h2>My Account</h2>

        <p>Welcome to your ShopKart account!</p>

        <div className="profile-details">

          <h3>Personal Information</h3>

          <p>
            <strong>Name:</strong> {user.name}
          </p>

          <p>
            <strong>Email:</strong> {user.email}
          </p>

          <Link to="/" className="continue-btn">
            Continue Shopping
          </Link>

        </div>

      </div>

    </section>
  );
}

export default Profile;
