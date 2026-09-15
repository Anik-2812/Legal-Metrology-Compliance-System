import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { OverviewTab } from './components/OverviewTab';
import { ScanInspectTab } from './components/ScanInspectTab';
import { BatchAuditTab } from './components/BatchAuditTab';
import { EcommerceAuditTab } from './components/EcommerceAuditTab';
import { RepositoryTab } from './components/RepositoryTab';
import { ReportsTab } from './components/ReportsTab';
import { RulesReferenceTab } from './components/RulesReferenceTab';
import { AuditReviewModal } from './components/AuditReviewModal';
import { InspectionDrawer } from './components/InspectionDrawer';
import { PrintReportModal } from './components/PrintReportModal';
import { LoginModal } from './components/LoginModal';
import { OfficerVerificationModal } from './components/OfficerVerificationModal';
import { SystemBootstrapWizard } from './components/SystemBootstrapWizard';
import { User, Inspection, DashboardSummary, SystemStatus } from './types';
import { INITIAL_INSPECTIONS } from './data/sampleInspections';

export default function App() {
  // Session & User State: Restored from sessionStorage if already authenticated
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = sessionStorage.getItem('lm_auth_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  // System Initialization State (Approach 1: One-Time Bootstrap)
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [checkingSystemStatus, setCheckingSystemStatus] = useState<boolean>(true);

  const [currentTab, setCurrentTab] = useState<string>('overview');
  const [inspections, setInspections] = useState<Inspection[]>(INITIAL_INSPECTIONS);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Clearance verification state
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState<boolean>(false);
  const [pendingVerificationsCount, setPendingVerificationsCount] = useState<number>(0);

  // Modals & Drawers
  const [selectedInspection, setSelectedInspection] = useState<Inspection | null>(null);
  const [reportModalInspection, setReportModalInspection] = useState<Inspection | null>(null);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState<boolean>(false);
  const [authModalConfig, setAuthModalConfig] = useState<{ isOpen: boolean; mode: 'signin' | 'signup' | 'status' }>({
    isOpen: false,
    mode: 'signin'
  });

  // Check system bootstrap status
  const checkSystemInit = useCallback(async () => {
    setCheckingSystemStatus(true);
    try {
      const res = await fetch('/api/system/status');
      if (res.ok) {
        const data = await res.json();
        setSystemStatus(data);
      }
    } catch (err) {
      console.warn('System status check failed:', err);
    } finally {
      setCheckingSystemStatus(false);
    }
  }, []);

  useEffect(() => {
    checkSystemInit();
  }, [checkSystemInit]);

  // Query pending verification count
  const loadVerificationStats = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/access-requests');
      if (res.ok) {
        const data = await res.json();
        if (data.stats) {
          setPendingVerificationsCount(data.stats.pending_count);
        }
      }
    } catch {
      // silently ignore if offline/bootstrapping
    }
  }, []);

  // Load dashboard data
  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [summaryRes, inspectionsRes] = await Promise.all([
        fetch('/api/dashboard/summary'),
        fetch('/api/inspections')
      ]);

      if (summaryRes.ok) {
        const sumData = await summaryRes.json();
        setSummary(sumData);
      }

      if (inspectionsRes.ok) {
        const listData = await inspectionsRes.json();
        const fullDetails = await Promise.all(
          listData.map(async (item: any) => {
            try {
              const dRes = await fetch(`/api/inspections/${item.raw_id}`);
              if (dRes.ok) return await dRes.json();
            } catch {}
            return null;
          })
        );
        const validDetails = fullDetails.filter(Boolean) as Inspection[];
        if (validDetails.length > 0) {
          setInspections(validDetails);
        }
      }
    } catch (err: any) {
      console.warn('Using client initial state:', err);
      const total = inspections.length;
      const compliant = inspections.filter(i => i.status === 'compliant').length;
      setSummary({
        total_scans: total,
        compliance_rate: total > 0 ? Number(((compliant / total) * 100).toFixed(1)) : 0,
        open_violations: inspections.reduce((acc, curr) => acc + curr.violations.length, 0),
        pending_review: inspections.filter(i => i.status === 'pending').length,
        violations_by_clause: [
          { clause: 'Rule 6(1)(e)', count: 3, description: 'MRP / Tax Qualifier' },
          { clause: 'Rule 8 / Sched II', count: 2, description: 'Font Height Minimum' },
          { clause: 'Rule 6(1)(a)', count: 2, description: 'Mfg / Importer Address' },
          { clause: 'Rule 6(1)(h)', count: 2, description: 'Consumer Care Contact' },
          { clause: 'Rule 6(1)(d)', count: 1, description: 'Month & Year of Packing' },
          { clause: 'Rule 6(1)(n)', count: 1, description: 'Country of Origin' }
        ]
      });
    } finally {
      setLoading(false);
    }
  }, [inspections.length]);

  useEffect(() => {
    loadDashboardData();
    loadVerificationStats();
  }, [loadDashboardData, loadVerificationStats]);

  // Open drawer by raw id
  const handleOpenInspection = async (rawId: number) => {
    const existing = inspections.find(i => i.raw_id === rawId);
    if (existing) {
      setSelectedInspection(existing);
    } else {
      try {
        const res = await fetch(`/api/inspections/${rawId}`);
        if (res.ok) {
          const data = await res.json();
          setSelectedInspection(data);
        }
      } catch (err) {
        console.error('Failed to load inspection detail', err);
      }
    }
  };

  // Open printable report modal
  const handleOpenReport = async (inspectionOrId: Inspection | number) => {
    if (typeof inspectionOrId === 'number') {
      const existing = inspections.find(i => i.raw_id === inspectionOrId);
      if (existing) {
        setReportModalInspection(existing);
      } else {
        try {
          const res = await fetch(`/api/inspections/${inspectionOrId}`);
          if (res.ok) {
            const data = await res.json();
            setReportModalInspection(data);
          }
        } catch (err) {
          console.error(err);
        }
      }
    } else {
      setReportModalInspection(inspectionOrId);
    }
  };

  // Toggle legal notice
  const handleToggleNotice = async (rawId: number) => {
    try {
      const res = await fetch(`/api/inspections/${rawId}/notice`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          officer_name: user?.name || 'R. Devan',
          badge_number: user?.badge_number || 'LM-MH-8841',
          hearing_date: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0]
        })
      });

      if (res.ok) {
        const data = await res.json();
        setInspections(prev =>
          prev.map(item =>
            item.raw_id === rawId
              ? {
                  ...item,
                  notice_issued: data.inspection.notice_issued,
                  notice_details: data.inspection.notice_details
                }
              : item
          )
        );
        if (selectedInspection && selectedInspection.raw_id === rawId) {
          setSelectedInspection(prev =>
            prev ? { ...prev, notice_issued: data.inspection.notice_issued, notice_details: data.inspection.notice_details } : null
          );
        }
      }
    } catch (err) {
      console.error('Failed to toggle notice on server:', err);
      setInspections(prev =>
        prev.map(item =>
          item.raw_id === rawId
            ? {
                ...item,
                notice_issued: !item.notice_issued,
                notice_details: !item.notice_issued
                  ? {
                      notice_ref: `NOT-2026-${String(rawId).padStart(4, '0')}`,
                      issued_at: new Date().toISOString(),
                      hearing_date: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
                      signatory: `${user?.name || 'R. Devan'} (${user?.badge_number || 'LM-MH-8841'})`
                    }
                  : undefined
              }
            : item
        )
      );
    }
  };

  // Add freshly scanned inspection
  const handleScanComplete = (newInspection: Inspection) => {
    setInspections(prev => [newInspection, ...prev]);
    setSelectedInspection(newInspection);
    loadDashboardData();
  };

  // Fast toggle user role for testing
  const handleSwitchUserRole = () => {
    if (!user) return;
    const toggled = user.role === 'officer'
      ? {
          id: 2,
          username: 'admin',
          name: 'Dr. A. Sharma',
          role: 'admin' as const,
          zone: 'HQ Central Flying Squad',
          badge_number: 'LM-HQ-0012'
        }
      : {
          id: 1,
          username: 'officer',
          name: 'R. Devan',
          role: 'officer' as const,
          zone: 'Zone 3 (Central)',
          badge_number: 'LM-MH-8841'
        };
    setUser(toggled);
    sessionStorage.setItem('lm_auth_user', JSON.stringify(toggled));
  };

  const handleSignOut = () => {
    setUser(null);
    try {
      sessionStorage.removeItem('lm_auth_user');
      sessionStorage.removeItem('lm_auth_token');
    } catch {}
  };

  // 1. Loading system status check
  if (checkingSystemStatus) {
    return (
      <div className="min-h-screen bg-[#172033] flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#9C7A3C] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-[#CBD5E1] tracking-wide">
            Verifying Statutory Security & Cadre Initialization…
          </p>
        </div>
      </div>
    );
  }

  // 2. Approach 1 Gate: If system is uninitialized (no Root Controller), open One-Time Bootstrap Wizard
  if (systemStatus && !systemStatus.is_initialized) {
    return (
      <SystemBootstrapWizard
        onBootstrapSuccess={(bootstrappedUser, token) => {
          setUser(bootstrappedUser);
          try {
            sessionStorage.setItem('lm_auth_user', JSON.stringify(bootstrappedUser));
            sessionStorage.setItem('lm_auth_token', token);
          } catch {}
          setSystemStatus({
            is_initialized: true,
            active_controllers_count: 1,
            total_users_count: 1,
            root_controller_name: bootstrappedUser.name
          });
          loadVerificationStats();
        }}
      />
    );
  }

  // 3. Normal Gate: User must log in
  if (!user) {
    return (
      <LoginModal
        initialMode={authModalConfig.mode}
        onLoginSuccess={(token, loggedUser) => {
          setUser(loggedUser);
          try {
            sessionStorage.setItem('lm_auth_user', JSON.stringify(loggedUser));
            sessionStorage.setItem('lm_auth_token', token);
          } catch {}
          setAuthModalConfig({ isOpen: false, mode: 'signin' });
          loadVerificationStats();
        }}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-[#EEF1F0] text-[#172033]" style={{ fontFamily: "'IBM Plex Sans', sans-serif" }}>
      {/* Sidebar Navigation */}
      <Sidebar
        currentTab={currentTab}
        onTabChange={(tabId) => {
          if (tabId === 'audit') {
            setIsAuditModalOpen(true);
          } else {
            setCurrentTab(tabId);
          }
        }}
        user={user}
        onSignOut={handleSignOut}
        onOpenSignUp={() => setAuthModalConfig({ isOpen: true, mode: 'signup' })}
        onOpenVerifications={() => setIsVerificationModalOpen(true)}
        pendingVerificationsCount={pendingVerificationsCount}
      />

      {/* Main View Area */}
      <div className="flex flex-1 flex-col overflow-x-hidden">
        <Header
          currentTab={currentTab}
          user={user}
          onNewInspection={() => setCurrentTab('scan')}
          onOpenAudit={() => setIsAuditModalOpen(true)}
          onSwitchUserRole={handleSwitchUserRole}
          onOpenSignUp={() => setAuthModalConfig({ isOpen: true, mode: 'signup' })}
          onOpenVerifications={() => setIsVerificationModalOpen(true)}
          pendingVerificationsCount={pendingVerificationsCount}
        />

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {currentTab === 'overview' && (
            <OverviewTab
              summary={summary}
              inspections={inspections}
              loading={loading}
              error={error}
              onOpenInspection={handleOpenInspection}
              onNewScan={() => setCurrentTab('scan')}
              onRefresh={loadDashboardData}
              onOpenVerifications={() => setIsVerificationModalOpen(true)}
              pendingVerificationsCount={pendingVerificationsCount}
              isAdmin={user.role === 'admin'}
            />
          )}

          {currentTab === 'scan' && (
            <ScanInspectTab
              onScanComplete={handleScanComplete}
              onOpenReport={handleOpenReport}
              onSwitchToBatch={() => setCurrentTab('batch')}
            />
          )}

          {currentTab === 'batch' && (
            <BatchAuditTab
              onOpenInspection={handleOpenInspection}
              onOpenReport={handleOpenReport}
              onNewSingleScan={() => setCurrentTab('scan')}
            />
          )}

          {currentTab === 'ecommerce' && (
            <EcommerceAuditTab
              onOpenReport={handleOpenReport}
            />
          )}

          {currentTab === 'repository' && (
            <RepositoryTab
              inspections={inspections}
              onOpenInspection={handleOpenInspection}
              onOpenReport={handleOpenReport}
            />
          )}

          {currentTab === 'reports' && (
            <ReportsTab
              inspections={inspections}
              onOpenReportModal={handleOpenReport}
              onToggleNotice={handleToggleNotice}
            />
          )}

          {currentTab === 'rules' && (
            <RulesReferenceTab />
          )}
        </main>
      </div>

      {/* Slide-over Inspection Detail Drawer */}
      <InspectionDrawer
        inspection={selectedInspection}
        onClose={() => setSelectedInspection(null)}
        onOpenReport={handleOpenReport}
        onToggleNotice={handleToggleNotice}
      />

      {/* Printable Report Dossier Modal */}
      <PrintReportModal
        inspection={reportModalInspection}
        onClose={() => setReportModalInspection(null)}
      />

      {/* Problem Statement Verification Audit Modal */}
      <AuditReviewModal
        isOpen={isAuditModalOpen}
        onClose={() => setIsAuditModalOpen(false)}
      />

      {/* Controller Officer Verification & Clearances Modal */}
      <OfficerVerificationModal
        isOpen={isVerificationModalOpen}
        onClose={() => {
          setIsVerificationModalOpen(false);
          loadVerificationStats();
        }}
        currentUser={user}
        onRequestCountChanged={(count) => setPendingVerificationsCount(count)}
        onLoginAsOfficer={async (officerUsername) => {
          try {
            const res = await fetch('/api/auth/login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                username: officerUsername,
                password: `${officerUsername}123`
              })
            });
            if (res.ok) {
              const data = await res.json();
              setUser(data.user);
              setIsVerificationModalOpen(false);
            }
          } catch (err) {
            console.error('Failed to login as officer:', err);
          }
        }}
      />

      {/* Officer Access Request & Authentication Modal */}
      {authModalConfig.isOpen && (
        <LoginModal
          initialMode={authModalConfig.mode}
          canClose={true}
          onClose={() => {
            setAuthModalConfig({ isOpen: false, mode: 'signin' });
            loadVerificationStats();
          }}
          onLoginSuccess={(_, loggedUser) => {
            setUser(loggedUser);
            setAuthModalConfig({ isOpen: false, mode: 'signin' });
            loadVerificationStats();
          }}
        />
      )}
    </div>
  );
}
