import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Applications from './pages/Applications';
import Templates from './pages/Templates';
import Logs from './pages/Logs';
import LogDetails from './pages/LogDetails';
import RegisterApp from './pages/RegisterApp';
import UpdateApp from './pages/UpdateApp';
import AppDetails from './pages/AppDetails';
import RegisterTemplate from './pages/RegisterTemplate';
import LoginSuccess from './LoginSuccess';
import LoginFailed from './LoginFailed';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Applications />} />
        <Route path="/applications/register" element={<RegisterApp />} />
        <Route path="/applications/:id" element={<AppDetails />} />
        <Route path="/applications/:id/edit" element={<UpdateApp />} />
        <Route path="/templates" element={<Templates />} />
        <Route path="/templates/create" element={<RegisterTemplate />} />
        <Route path="/logs" element={<Logs />} />
        <Route path="/logs/:id" element={<LogDetails />} />
        <Route path="/login-success" element={<LoginSuccess />} />
        <Route path="/login-failed" element={<LoginFailed />} />
      </Routes>
    </Router>
  );
}


export default App;
