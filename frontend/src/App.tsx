import AuthPage from './pages/AuthPage';
import AdminPage from './pages/AdminPage';
import NewsPage from './pages/NewsPage';
import RankingPage from './pages/RankingPage';
import ComparePage from './pages/ComparePage';
import SuggestionsPage from './pages/SuggestionsPage';
import { Route, Routes } from 'react-router';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import ModelPage from './pages/ModelPage';
import ModelsPage from './pages/ModelsPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="news" element={<NewsPage />} />
        <Route path="ranking" element={<RankingPage />} />
        <Route path="compare" element={<ComparePage />} />
        <Route path="suggestions" element={<SuggestionsPage />} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="register" element={<AuthPage mode="register" />} />
        <Route path="account" element={<AuthPage mode="account" />} />
        <Route path="models" element={<ModelsPage />} />
        <Route path="models/:slug" element={<ModelPage />} />
        <Route path="admin" element={<AdminPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
