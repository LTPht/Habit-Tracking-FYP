import { Navigate } from "react-router-dom";

function RequireAuth({ user, children }) {
  return user ? children : <Navigate to="/" replace />;
}

export default RequireAuth;