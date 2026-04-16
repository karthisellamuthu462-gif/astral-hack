import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Overview from './pages/Overview';
import TeamPerformance from './pages/TeamPerformance';
import QueryPipeline from './pages/QueryPipeline';
import QueryDetail from './pages/QueryDetail';
import SLACompliance from './pages/SLACompliance';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Overview />} />
        <Route path="teams" element={<TeamPerformance />} />
        <Route path="pipeline" element={<QueryPipeline />} />
        <Route path="sla" element={<SLACompliance />} />
        <Route path="queries/:id" element={<QueryDetail />} />
      </Route>
    </Routes>
  );
}
