import React from 'react';
import { Link } from 'react-router-dom';

const Unauthorized = () => {
  return (
    <div className="container-fluid vh-100 d-flex justify-content-center align-items-center">
      <div className="text-center">
        <div className="mb-4">
          <i className="fas fa-exclamation-triangle text-warning" style={{ fontSize: '5rem' }}></i>
        </div>
        <h1 className="display-4 text-danger mb-3">403</h1>
        <h2 className="mb-4">Access Denied</h2>
        <p className="lead mb-4">You don't have permission to access this page.</p>
        <Link to="/" className="btn btn-primary btn-lg">
          <i className="fas fa-home me-2"></i>
          Go Home
        </Link>
      </div>
    </div>
  );
};

export default Unauthorized;



