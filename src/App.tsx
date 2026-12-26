import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MignoteProvider } from './context/MignoteContext';
import { AuthGate } from './components/AuthGate';
import { AppShell } from './components/AppShell';
import { ExecutiveDashboard } from './pages/ExecutiveDashboard';
import { HouseholdIntake } from './pages/HouseholdIntake';
import { BeneficiaryRegistry } from './pages/BeneficiaryRegistry';
import { LivelihoodRoadmaps } from './pages/LivelihoodRoadmaps';
import { SRIMonitoring } from './pages/SRIMonitoring';
import { HomeVisits } from './pages/HomeVisits';
import { FinanceLedger } from './pages/FinanceLedger';
import { EducationHealth } from './pages/EducationHealth';
import { SafeguardingVault } from './pages/SafeguardingVault';
import { CBCMFeedback } from './pages/CBCMFeedback';
import { MELLogFrame } from './pages/MELLogFrame';
import { ReportStudio } from './pages/ReportStudio';
import { AgentActivityCentre } from './pages/AgentActivityCentre';
import { ApprovalCentre } from './pages/ApprovalCentre';
import { DataQualityReconciliation } from './pages/DataQualityReconciliation';
import { AdminSettings } from './pages/AdminSettings';
import { OntologyExplorer } from './pages/OntologyExplorer';

export default function App() {
  return (
    <MignoteProvider>
      <AuthGate>
        <BrowserRouter>
          <AppShell>
            <Routes>
              <Route path="/" element={<ExecutiveDashboard />} />
              <Route path="/intake" element={<HouseholdIntake />} />
              <Route path="/beneficiaries" element={<BeneficiaryRegistry />} />
              <Route path="/roadmaps" element={<LivelihoodRoadmaps />} />
              <Route path="/sri" element={<SRIMonitoring />} />
              <Route path="/home-visits" element={<HomeVisits />} />
              <Route path="/finance" element={<FinanceLedger />} />
              <Route path="/education-health" element={<EducationHealth />} />
              <Route path="/safeguarding" element={<SafeguardingVault />} />
              <Route path="/cbcm" element={<CBCMFeedback />} />
              <Route path="/mel" element={<MELLogFrame />} />
              <Route path="/reports" element={<ReportStudio />} />
              <Route path="/ontology" element={<OntologyExplorer />} />
              <Route path="/agents" element={<AgentActivityCentre />} />
              <Route path="/approvals" element={<ApprovalCentre />} />
              <Route path="/data-quality" element={<DataQualityReconciliation />} />
              <Route path="/settings" element={<AdminSettings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        </BrowserRouter>
      </AuthGate>
    </MignoteProvider>
  );
}
