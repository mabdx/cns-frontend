import { Link } from 'react-router-dom';
import './Navbar.css';

const Navbar = () => {
  return (
    <nav className="navbar">
      <div className="navbar-logo">
        <Link to="/">CNS</Link>
      </div>
      <ul className="navbar-links">
        <li>
          <Link to="/">Applications</Link>
        </li>
        <li>
          <Link to="/templates">Templates</Link>
        </li>
        <li>
          <Link to="/send-notification">Send Notification</Link>
        </li>
        <li>
          <Link to="/logs">Logs</Link>
        </li>
      </ul>
    </nav>
  );
};

export default Navbar;
