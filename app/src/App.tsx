import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Shell } from './components/Shell'
import { FeatureGate } from './components/FeatureGate'
import { useApp } from './lib/store'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import VideoWizard from './pages/VideoWizard'
import ImageMaker from './pages/ImageMaker'
import ProductSuite from './pages/ProductSuite'
import ProductMaker from './pages/ProductMaker'
import WebsiteMaker from './pages/WebsiteMaker'
import FacelessFinder from './pages/FacelessFinder'
import TrendFinder from './pages/TrendFinder'
import StoreFinder from './pages/StoreFinder'
import ProductResearch from './pages/ProductResearch'
import AdLibrary from './pages/AdLibrary'
import PromptMaker from './pages/PromptMaker'
import Coach from './pages/Coach'
import Autopilot from './pages/Autopilot'
import Settings from './pages/Settings'
import HistoryPage from './pages/History'
import Pricing from './pages/Pricing'
import Tutorial from './pages/Tutorial'
import StyleGuide from './pages/StyleGuide'
import Admin from './pages/Admin'

function Protected({ children }: { children: React.ReactNode }) {
  const { user } = useApp()
  const loc = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  return (
    <Shell>
      <FeatureGate>{children}</FeatureGate>
    </Shell>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
      <Route path="/video-maker" element={<Protected><VideoWizard /></Protected>} />
      <Route path="/image-maker" element={<Protected><ImageMaker /></Protected>} />
      <Route path="/product-suite" element={<Protected><ProductSuite /></Protected>} />
      <Route path="/product-maker" element={<Protected><ProductMaker /></Protected>} />
      <Route path="/website-maker" element={<Protected><WebsiteMaker /></Protected>} />
      <Route path="/faceless-finder" element={<Protected><FacelessFinder /></Protected>} />
      <Route path="/trend-finder" element={<Protected><TrendFinder /></Protected>} />
      <Route path="/store-finder" element={<Protected><StoreFinder /></Protected>} />
      <Route path="/product-research" element={<Protected><ProductResearch /></Protected>} />
      <Route path="/ad-library" element={<Protected><AdLibrary /></Protected>} />
      <Route path="/prompt-maker" element={<Protected><PromptMaker /></Protected>} />
      <Route path="/coach" element={<Protected><Coach /></Protected>} />
      <Route path="/autopilot" element={<Protected><Autopilot /></Protected>} />
      <Route path="/settings" element={<Protected><Settings /></Protected>} />
      <Route path="/history" element={<Protected><HistoryPage /></Protected>} />
      <Route path="/pricing" element={<Protected><Pricing /></Protected>} />
      <Route path="/tutorial" element={<Protected><Tutorial /></Protected>} />
      <Route path="/styleguide" element={<Protected><StyleGuide /></Protected>} />
      <Route path="/admin" element={<Protected><Admin /></Protected>} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
