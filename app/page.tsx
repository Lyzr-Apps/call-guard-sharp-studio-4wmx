'use client'

import React, { useState, useCallback, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Progress } from '@/components/ui/progress'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import {
  HiChartBar,
  HiClock,
  HiCog6Tooth,
  HiBell,
  HiMagnifyingGlass,
  HiArrowPath,
  HiChevronDown,
  HiChevronUp,
  HiXMark,
  HiFunnel,
  HiBars3,
  HiPhone,
  HiExclamationTriangle,
  HiShieldCheck,
  HiSignal,
  HiWrench,
  HiArrowTrendingUp,
  HiArrowTrendingDown,
  HiCheckCircle,
  HiPaperAirplane,
  HiDocumentText,
  HiChevronLeft,
  HiChevronRight,
  HiInformationCircle,
  HiPlus,
  HiEye,
  HiArrowLeft,
} from 'react-icons/hi2'

// ─── Agent IDs ────────────────────────────────────────────
const MANAGER_AGENT_ID = '69989e1dd78da1f9cbad3f48'
const ALERT_DISPATCHER_AGENT_ID = '69989e2e19933407947551ae'

// ─── TypeScript Interfaces ────────────────────────────────
interface IssuesByCategory {
  quality: number
  compliance: number
  sentiment: number
  operations: number
}

interface PrioritizedIssue {
  rank: number
  category: string
  title: string
  severity: string
  description: string
  excerpt: string
}

interface QualityComplianceSummary {
  overall_rating: string
  script_deviation_score: number
  compliance_flags_count: number
  key_findings: string[]
}

interface SentimentCxSummary {
  overall_sentiment: string
  cx_rating: number
  frustration_points_count: number
  key_findings: string[]
}

interface OperationsSummary {
  efficiency_score: number
  resolution_status: string
  bottlenecks_count: number
  key_findings: string[]
}

interface CallAnalysisResult {
  call_id: string
  overall_severity: string
  executive_summary: string
  total_issues_found: number
  issues_by_category: IssuesByCategory
  prioritized_issues: PrioritizedIssue[]
  quality_compliance_summary: QualityComplianceSummary
  sentiment_cx_summary: SentimentCxSummary
  operations_summary: OperationsSummary
  recommendations: string[]
  alert_recommended: boolean
}

interface AnalyzedCall {
  id: string
  callId: string
  transcript: string
  analyzedAt: string
  data: CallAnalysisResult
}

interface AlertResult {
  alert_sent: boolean
  channel: string
  message_preview: string
  timestamp: string
  status: string
}

interface AlertSettings {
  slackChannel: string
  thresholds: {
    critical: boolean
    high: boolean
    medium: boolean
    low: boolean
  }
}

type ViewType = 'dashboard' | 'history' | 'settings' | 'detail'

// ─── Sample Data ──────────────────────────────────────────
const SAMPLE_CALLS: AnalyzedCall[] = [
  {
    id: 'sample-1',
    callId: 'CALL-2024-0847',
    transcript: 'Sample transcript for demo purposes.',
    analyzedAt: '2025-02-20T14:30:00Z',
    data: {
      call_id: 'CALL-2024-0847',
      overall_severity: 'Critical',
      executive_summary: 'Customer reported being charged twice for subscription renewal. Agent failed to verify account before processing refund, violating compliance protocol SEC-204. Customer expressed extreme frustration with hold times exceeding 12 minutes. Issue escalation was delayed due to incorrect routing.',
      total_issues_found: 6,
      issues_by_category: { quality: 2, compliance: 2, sentiment: 1, operations: 1 },
      prioritized_issues: [
        { rank: 1, category: 'Compliance', title: 'Missing Identity Verification', severity: 'Critical', description: 'Agent processed a refund without completing the mandatory 3-step identity verification protocol (SEC-204).', excerpt: 'Agent: "Sure, I can process that refund right away for you." -- No verification steps were performed.' },
        { rank: 2, category: 'Quality', title: 'Script Deviation on Greeting', severity: 'High', description: 'Agent did not follow the standard greeting script including company name and personal introduction.', excerpt: 'Agent: "Hello, how can I help?" -- Missing: company name, agent name, department.' },
        { rank: 3, category: 'Sentiment', title: 'Unaddressed Customer Frustration', severity: 'High', description: 'Customer expressed frustration 3 times about hold times but agent did not acknowledge or empathize.', excerpt: 'Customer: "I have been waiting for over 12 minutes, this is unacceptable!" Agent: "Let me look into that."' },
        { rank: 4, category: 'Operations', title: 'Incorrect Ticket Routing', severity: 'Medium', description: 'Ticket was initially routed to billing instead of fraud department, causing 8-minute delay.', excerpt: 'System note: Ticket reassigned from BILLING to FRAUD at 14:22.' },
        { rank: 5, category: 'Quality', title: 'Missing Call Summary', severity: 'Medium', description: 'Agent did not provide end-of-call summary or confirm next steps with customer.', excerpt: 'Agent: "Is there anything else?" Customer: "No." Agent: "Thank you, goodbye."' },
        { rank: 6, category: 'Compliance', title: 'PCI Data Handling Warning', severity: 'Low', description: 'Agent asked customer to read full card number aloud instead of using secure entry system.', excerpt: 'Agent: "Can you read me your card number?"' },
      ],
      quality_compliance_summary: {
        overall_rating: 'Below Standard',
        script_deviation_score: 62,
        compliance_flags_count: 2,
        key_findings: ['Identity verification skipped before refund', 'Standard greeting script not followed', 'Call summary omitted at end', 'PCI-DSS secure entry not used for card data'],
      },
      sentiment_cx_summary: {
        overall_sentiment: 'Negative',
        cx_rating: 3.2,
        frustration_points_count: 3,
        key_findings: ['Customer frustrated with 12+ minute hold time', 'Agent failed to empathize or acknowledge frustration', 'No proactive service recovery offered', 'Customer tone shifted from neutral to hostile mid-call'],
      },
      operations_summary: {
        efficiency_score: 45,
        resolution_status: 'Partially Resolved',
        bottlenecks_count: 2,
        key_findings: ['Ticket misrouted causing 8-minute delay', 'No first-call resolution achieved', 'Follow-up required for fraud investigation', 'System latency noted during refund processing'],
      },
      recommendations: [
        'Mandatory retraining on SEC-204 identity verification protocol for this agent',
        'Implement automated compliance checks that block refund processing until verification steps are completed',
        'Add empathy response training module focusing on acknowledgment of wait times',
        'Review IVR routing logic for fraud-related keywords to prevent misrouting',
        'Conduct quality review of last 30 calls from this agent for pattern detection',
      ],
      alert_recommended: true,
    },
  },
  {
    id: 'sample-2',
    callId: 'CALL-2024-0848',
    transcript: 'Sample transcript for demo purposes.',
    analyzedAt: '2025-02-20T13:15:00Z',
    data: {
      call_id: 'CALL-2024-0848',
      overall_severity: 'Low',
      executive_summary: 'Routine billing inquiry handled efficiently. Agent followed all scripts and compliance protocols. Minor suggestion for improved closing statement.',
      total_issues_found: 1,
      issues_by_category: { quality: 1, compliance: 0, sentiment: 0, operations: 0 },
      prioritized_issues: [
        { rank: 1, category: 'Quality', title: 'Closing Statement Enhancement', severity: 'Low', description: 'Agent could improve closing by reiterating key actions taken and confirming customer satisfaction.', excerpt: 'Agent: "Anything else? Great, have a good day."' },
      ],
      quality_compliance_summary: {
        overall_rating: 'Good',
        script_deviation_score: 88,
        compliance_flags_count: 0,
        key_findings: ['Standard greeting followed correctly', 'Identity verification completed', 'Closing statement could be more thorough'],
      },
      sentiment_cx_summary: {
        overall_sentiment: 'Positive',
        cx_rating: 8.1,
        frustration_points_count: 0,
        key_findings: ['Customer tone remained positive throughout', 'Agent demonstrated good active listening', 'Quick resolution contributed to satisfaction'],
      },
      operations_summary: {
        efficiency_score: 92,
        resolution_status: 'Resolved',
        bottlenecks_count: 0,
        key_findings: ['First-call resolution achieved', 'Call duration within optimal range', 'No system issues noted'],
      },
      recommendations: ['Enhance closing statement to include summary of actions taken'],
      alert_recommended: false,
    },
  },
  {
    id: 'sample-3',
    callId: 'CALL-2024-0849',
    transcript: 'Sample transcript for demo purposes.',
    analyzedAt: '2025-02-20T11:45:00Z',
    data: {
      call_id: 'CALL-2024-0849',
      overall_severity: 'High',
      executive_summary: 'Customer cancellation request revealed retention script was not attempted. Agent failed to offer any retention incentives or escalate to retention team as required by policy.',
      total_issues_found: 4,
      issues_by_category: { quality: 1, compliance: 1, sentiment: 1, operations: 1 },
      prioritized_issues: [
        { rank: 1, category: 'Compliance', title: 'Retention Script Not Executed', severity: 'High', description: 'Company policy requires retention offer before processing any cancellation. Agent processed cancellation immediately.', excerpt: 'Customer: "I want to cancel." Agent: "I will process that for you right now."' },
        { rank: 2, category: 'Quality', title: 'No Discovery Questions Asked', severity: 'High', description: 'Agent did not ask why customer wanted to cancel or explore resolution options.', excerpt: 'No discovery questions were asked during the interaction.' },
        { rank: 3, category: 'Sentiment', title: 'Missed Win-Back Opportunity', severity: 'Medium', description: 'Customer hesitated before confirming cancellation, suggesting openness to retention offers.', excerpt: 'Customer: "Well... I guess go ahead and cancel it then."' },
        { rank: 4, category: 'Operations', title: 'No Retention Team Escalation', severity: 'Medium', description: 'Cancellation requests must be routed to retention specialists per SOP-112.', excerpt: 'Call ended without any transfer attempt to retention team.' },
      ],
      quality_compliance_summary: {
        overall_rating: 'Poor',
        script_deviation_score: 35,
        compliance_flags_count: 1,
        key_findings: ['Retention script completely skipped', 'No discovery questions asked', 'Required disclosures not provided before cancellation'],
      },
      sentiment_cx_summary: {
        overall_sentiment: 'Neutral',
        cx_rating: 5.5,
        frustration_points_count: 1,
        key_findings: ['Customer showed hesitation indicating potential retention', 'No empathy or concern expressed by agent', 'Transaction felt impersonal and rushed'],
      },
      operations_summary: {
        efficiency_score: 60,
        resolution_status: 'Completed (Non-Optimal)',
        bottlenecks_count: 1,
        key_findings: ['Retention team bypass reduces save rate metrics', 'No follow-up survey triggered', 'Cancellation reason not logged in CRM'],
      },
      recommendations: [
        'Immediate coaching session on retention protocols (SOP-112)',
        'Implement system-level gate requiring retention offer before cancellation processing',
        'Add mandatory cancellation reason dropdown in CRM before completion',
        'Review agent performance metrics for customer retention rate',
      ],
      alert_recommended: true,
    },
  },
]

// ─── Helpers ──────────────────────────────────────────────
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-0.5">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-0.5">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm leading-snug">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm leading-snug">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-0.5" />
        return <p key={i} className="text-sm leading-snug">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function severityColor(severity: string): string {
  const s = (severity ?? '').toLowerCase()
  if (s === 'critical') return 'bg-red-600 text-white'
  if (s === 'high') return 'bg-amber-600 text-white'
  if (s === 'medium') return 'bg-purple-600 text-white'
  if (s === 'low') return 'bg-blue-600 text-white'
  if (s === 'clean') return 'bg-emerald-600 text-white'
  return 'bg-muted text-muted-foreground'
}

function severityBorderColor(severity: string): string {
  const s = (severity ?? '').toLowerCase()
  if (s === 'critical') return 'border-l-red-600'
  if (s === 'high') return 'border-l-amber-600'
  if (s === 'medium') return 'border-l-purple-600'
  if (s === 'low') return 'border-l-blue-600'
  if (s === 'clean') return 'border-l-emerald-600'
  return 'border-l-muted'
}

function formatTimestamp(ts: string): string {
  try {
    const d = new Date(ts)
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return ts
  }
}

function generateCallId(): string {
  const n = Math.floor(Math.random() * 9000) + 1000
  return `CALL-${new Date().getFullYear()}-${n}`
}

// ─── ErrorBoundary ────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-sm text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Sidebar Component ────────────────────────────────────
function AppSidebar({
  activeView,
  onNavigate,
  collapsed,
  onToggle,
}: {
  activeView: ViewType
  onNavigate: (v: ViewType) => void
  collapsed: boolean
  onToggle: () => void
}) {
  const navItems: { key: ViewType; label: string; icon: React.ReactNode }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: <HiChartBar className="w-5 h-5" /> },
    { key: 'history', label: 'Call History', icon: <HiClock className="w-5 h-5" /> },
    { key: 'settings', label: 'Alert Settings', icon: <HiCog6Tooth className="w-5 h-5" /> },
  ]

  return (
    <div className={`flex flex-col h-full bg-[hsl(220,24%,8%)] border-r border-border transition-all duration-200 ${collapsed ? 'w-14' : 'w-52'}`}>
      <div className="flex items-center justify-between p-3 border-b border-border">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-sm bg-primary flex items-center justify-center">
              <HiPhone className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="text-sm font-semibold tracking-tight">RCM</span>
          </div>
        )}
        <button onClick={onToggle} className="p-1 rounded-sm hover:bg-secondary transition-colors">
          {collapsed ? <HiChevronRight className="w-4 h-4" /> : <HiChevronLeft className="w-4 h-4" />}
        </button>
      </div>
      <nav className="flex-1 p-2 space-y-0.5">
        {navItems.map((item) => (
          <button
            key={item.key}
            onClick={() => onNavigate(item.key)}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-sm text-sm transition-colors ${activeView === item.key ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'}`}
          >
            {item.icon}
            {!collapsed && <span className="font-medium">{item.label}</span>}
          </button>
        ))}
      </nav>
      <div className="p-2 border-t border-border">
        <div className={`flex items-center gap-2 px-2.5 py-2 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
          {!collapsed && <span className="text-xs text-muted-foreground">System Online</span>}
        </div>
      </div>
    </div>
  )
}

// ─── Stats Card ───────────────────────────────────────────
function StatCard({
  label,
  value,
  icon,
  trend,
  trendUp,
}: {
  label: string
  value: string | number
  icon: React.ReactNode
  trend?: string
  trendUp?: boolean
}) {
  return (
    <Card className="border border-border bg-card">
      <CardContent className="p-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{label}</span>
          <div className="text-muted-foreground">{icon}</div>
        </div>
        <div className="font-mono text-2xl font-semibold">{value}</div>
        {trend && (
          <div className={`flex items-center gap-1 mt-1 text-xs ${trendUp ? 'text-emerald-500' : 'text-red-500'}`}>
            {trendUp ? <HiArrowTrendingUp className="w-3.5 h-3.5" /> : <HiArrowTrendingDown className="w-3.5 h-3.5" />}
            <span>{trend}</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ─── Severity Badge ───────────────────────────────────────
function SeverityBadge({ severity }: { severity: string }) {
  return (
    <Badge className={`${severityColor(severity)} text-[10px] font-semibold uppercase tracking-wider rounded-sm px-1.5 py-0.5`}>
      {severity || 'Unknown'}
    </Badge>
  )
}

// ─── Issue Category Icon ──────────────────────────────────
function CategoryIcon({ category }: { category: string }) {
  const c = (category ?? '').toLowerCase()
  if (c === 'quality') return <HiShieldCheck className="w-4 h-4 text-blue-400" />
  if (c === 'compliance') return <HiExclamationTriangle className="w-4 h-4 text-amber-400" />
  if (c === 'sentiment') return <HiSignal className="w-4 h-4 text-purple-400" />
  if (c === 'operations') return <HiWrench className="w-4 h-4 text-emerald-400" />
  return <HiInformationCircle className="w-4 h-4 text-muted-foreground" />
}

// ─── Analysis Skeleton ────────────────────────────────────
function AnalysisSkeleton() {
  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="h-8 w-8 rounded-sm" />
        <div className="space-y-1.5 flex-1">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        <Skeleton className="h-5 w-16 rounded-sm" />
      </div>
      <Skeleton className="h-20 w-full" />
      <div className="grid grid-cols-4 gap-2">
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
      </div>
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  )
}

// ─── Dashboard View ───────────────────────────────────────
function DashboardView({
  calls,
  onSelectCall,
  onOpenAnalyze,
  sampleMode,
}: {
  calls: AnalyzedCall[]
  onSelectCall: (c: AnalyzedCall) => void
  onOpenAnalyze: () => void
  sampleMode: boolean
}) {
  const totalCalls = calls.length
  const totalIssues = calls.reduce((sum, c) => sum + (c.data?.total_issues_found ?? 0), 0)
  const criticalAlerts = calls.filter((c) => (c.data?.overall_severity ?? '').toLowerCase() === 'critical').length
  const avgSentiment = calls.length > 0
    ? (calls.reduce((sum, c) => sum + (c.data?.sentiment_cx_summary?.cx_rating ?? 0), 0) / calls.length).toFixed(1)
    : '0.0'

  // Issue distribution
  const issueDist = calls.reduce(
    (acc, c) => {
      const cat = c.data?.issues_by_category
      acc.quality += cat?.quality ?? 0
      acc.compliance += cat?.compliance ?? 0
      acc.sentiment += cat?.sentiment ?? 0
      acc.operations += cat?.operations ?? 0
      return acc
    },
    { quality: 0, compliance: 0, sentiment: 0, operations: 0 }
  )
  const totalDistIssues = issueDist.quality + issueDist.compliance + issueDist.sentiment + issueDist.operations

  // Severity breakdown
  const severityCounts = calls.reduce(
    (acc, c) => {
      const s = (c.data?.overall_severity ?? '').toLowerCase()
      if (s === 'critical') acc.critical++
      else if (s === 'high') acc.high++
      else if (s === 'medium') acc.medium++
      else if (s === 'low') acc.low++
      else acc.clean++
      return acc
    },
    { critical: 0, high: 0, medium: 0, low: 0, clean: 0 }
  )

  return (
    <div className="space-y-4">
      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total Analyzed" value={totalCalls} icon={<HiPhone className="w-4 h-4" />} trend={sampleMode ? '+3 today' : undefined} trendUp={true} />
        <StatCard label="Issues Found" value={totalIssues} icon={<HiExclamationTriangle className="w-4 h-4" />} trend={sampleMode ? '11 total' : undefined} trendUp={false} />
        <StatCard label="Critical Alerts" value={criticalAlerts} icon={<HiBell className="w-4 h-4" />} trend={sampleMode ? '1 active' : undefined} trendUp={false} />
        <StatCard label="Avg CX Rating" value={avgSentiment} icon={<HiSignal className="w-4 h-4" />} trend={sampleMode ? '/10 scale' : undefined} trendUp={Number(avgSentiment) >= 5} />
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent Calls Feed */}
        <div className="lg:col-span-2">
          <Card className="border border-border bg-card">
            <CardHeader className="p-3 pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Recent Analyses</CardTitle>
                <Button variant="outline" size="sm" onClick={onOpenAnalyze} className="h-7 text-xs gap-1">
                  <HiPlus className="w-3.5 h-3.5" />
                  Analyze
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {calls.length === 0 ? (
                <div className="p-8 text-center">
                  <HiDocumentText className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground mb-1">No calls analyzed yet</p>
                  <p className="text-xs text-muted-foreground mb-3">Click "Analyze Calls" to get started.</p>
                  <Button variant="default" size="sm" onClick={onOpenAnalyze} className="text-xs">
                    Analyze Calls
                  </Button>
                </div>
              ) : (
                <ScrollArea className="max-h-[420px]">
                  <div className="divide-y divide-border">
                    {calls.map((call) => (
                      <button
                        key={call.id}
                        onClick={() => onSelectCall(call)}
                        className="w-full text-left p-3 hover:bg-secondary/50 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-mono text-xs font-semibold">{call.callId}</span>
                              <SeverityBadge severity={call.data?.overall_severity ?? 'Unknown'} />
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-2 leading-snug">{call.data?.executive_summary ?? 'No summary available'}</p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-[10px] text-muted-foreground font-mono">{formatTimestamp(call.analyzedAt)}</p>
                            <div className="flex items-center gap-1 mt-1 justify-end">
                              <span className="text-[10px] text-muted-foreground">{call.data?.total_issues_found ?? 0} issues</span>
                            </div>
                          </div>
                        </div>
                        {/* Issue category mini-bar */}
                        <div className="flex gap-2 mt-2">
                          {(call.data?.issues_by_category?.quality ?? 0) > 0 && (
                            <span className="flex items-center gap-0.5 text-[10px] text-blue-400"><HiShieldCheck className="w-3 h-3" />{call.data.issues_by_category.quality}</span>
                          )}
                          {(call.data?.issues_by_category?.compliance ?? 0) > 0 && (
                            <span className="flex items-center gap-0.5 text-[10px] text-amber-400"><HiExclamationTriangle className="w-3 h-3" />{call.data.issues_by_category.compliance}</span>
                          )}
                          {(call.data?.issues_by_category?.sentiment ?? 0) > 0 && (
                            <span className="flex items-center gap-0.5 text-[10px] text-purple-400"><HiSignal className="w-3 h-3" />{call.data.issues_by_category.sentiment}</span>
                          )}
                          {(call.data?.issues_by_category?.operations ?? 0) > 0 && (
                            <span className="flex items-center gap-0.5 text-[10px] text-emerald-400"><HiWrench className="w-3 h-3" />{call.data.issues_by_category.operations}</span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Panel */}
        <div className="space-y-4">
          {/* Issue Distribution */}
          <Card className="border border-border bg-card">
            <CardHeader className="p-3 pb-2">
              <CardTitle className="text-sm font-semibold">Issue Distribution</CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-0 space-y-2.5">
              {[
                { label: 'Quality', count: issueDist.quality, color: 'bg-blue-500', icon: <HiShieldCheck className="w-3.5 h-3.5 text-blue-400" /> },
                { label: 'Compliance', count: issueDist.compliance, color: 'bg-amber-500', icon: <HiExclamationTriangle className="w-3.5 h-3.5 text-amber-400" /> },
                { label: 'Sentiment', count: issueDist.sentiment, color: 'bg-purple-500', icon: <HiSignal className="w-3.5 h-3.5 text-purple-400" /> },
                { label: 'Operations', count: issueDist.operations, color: 'bg-emerald-500', icon: <HiWrench className="w-3.5 h-3.5 text-emerald-400" /> },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      {item.icon}
                      <span className="text-xs">{item.label}</span>
                    </div>
                    <span className="font-mono text-xs font-semibold">{item.count}</span>
                  </div>
                  <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.color} rounded-full transition-all duration-300`}
                      style={{ width: totalDistIssues > 0 ? `${(item.count / totalDistIssues) * 100}%` : '0%' }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Severity Breakdown */}
          <Card className="border border-border bg-card">
            <CardHeader className="p-3 pb-2">
              <CardTitle className="text-sm font-semibold">Severity Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-0">
              <div className="space-y-1.5">
                {[
                  { label: 'Critical', count: severityCounts.critical, cls: 'text-red-500' },
                  { label: 'High', count: severityCounts.high, cls: 'text-amber-500' },
                  { label: 'Medium', count: severityCounts.medium, cls: 'text-purple-500' },
                  { label: 'Low', count: severityCounts.low, cls: 'text-blue-500' },
                  { label: 'Clean', count: severityCounts.clean, cls: 'text-emerald-500' },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between py-1">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${item.cls.replace('text-', 'bg-')}`} />
                      <span className="text-xs">{item.label}</span>
                    </div>
                    <span className="font-mono text-xs font-semibold">{item.count}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Agent Info */}
          <Card className="border border-border bg-card">
            <CardHeader className="p-3 pb-2">
              <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Agents</CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-0 space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span className="text-xs">Call Monitor Manager</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span className="text-xs">Alert Dispatcher (Slack)</span>
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">Manager coordinates Quality, Sentiment, and Operations sub-agents internally.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// ─── Call Detail View ─────────────────────────────────────
function CallDetailView({
  call,
  onBack,
  alertSettings,
  activeAgentId,
  onSendAlert,
  alertStatus,
  alertError,
}: {
  call: AnalyzedCall
  onBack: () => void
  alertSettings: AlertSettings
  activeAgentId: string | null
  onSendAlert: (call: AnalyzedCall) => void
  alertStatus: string
  alertError: string
}) {
  const data = call.data
  const severity = data?.overall_severity ?? 'Unknown'
  const isCriticalOrHigh = ['critical', 'high'].includes(severity.toLowerCase())

  const qualitySummary = data?.quality_compliance_summary
  const sentimentSummary = data?.sentiment_cx_summary
  const opsSummary = data?.operations_summary
  const issues = Array.isArray(data?.prioritized_issues) ? data.prioritized_issues : []
  const recommendations = Array.isArray(data?.recommendations) ? data.recommendations : []

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack} className="h-7 px-2">
            <HiArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-sm font-semibold">{call.callId}</h2>
              <SeverityBadge severity={severity} />
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">Analyzed {formatTimestamp(call.analyzedAt)}</p>
          </div>
        </div>
        {isCriticalOrHigh && (
          <Button
            size="sm"
            className="h-7 text-xs gap-1 bg-red-600 hover:bg-red-700 text-white"
            onClick={() => onSendAlert(call)}
            disabled={activeAgentId === ALERT_DISPATCHER_AGENT_ID}
          >
            {activeAgentId === ALERT_DISPATCHER_AGENT_ID ? (
              <><HiArrowPath className="w-3.5 h-3.5 animate-spin" /> Sending...</>
            ) : (
              <><HiBell className="w-3.5 h-3.5" /> Send Alert</>
            )}
          </Button>
        )}
      </div>

      {/* Alert status messages */}
      {alertStatus && (
        <div className="p-2 bg-emerald-900/30 border border-emerald-700/30 rounded-sm text-xs text-emerald-400 flex items-center gap-2">
          <HiCheckCircle className="w-4 h-4 flex-shrink-0" />
          <span>{alertStatus}</span>
        </div>
      )}
      {alertError && (
        <div className="p-2 bg-red-900/30 border border-red-700/30 rounded-sm text-xs text-red-400 flex items-center gap-2">
          <HiExclamationTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{alertError}</span>
        </div>
      )}

      {/* Executive Summary */}
      <Card className="border border-border bg-card">
        <CardHeader className="p-3 pb-2">
          <CardTitle className="text-sm font-semibold">Executive Summary</CardTitle>
        </CardHeader>
        <CardContent className="p-3 pt-0">
          <p className="text-sm leading-snug text-foreground/90">{data?.executive_summary ?? 'No summary available'}</p>
          <div className="grid grid-cols-4 gap-2 mt-3">
            <div className="text-center p-2 bg-secondary/50 rounded-sm">
              <p className="font-mono text-lg font-semibold">{data?.total_issues_found ?? 0}</p>
              <p className="text-[10px] text-muted-foreground">Total Issues</p>
            </div>
            <div className="text-center p-2 bg-secondary/50 rounded-sm">
              <p className="font-mono text-lg font-semibold">{data?.issues_by_category?.quality ?? 0}</p>
              <p className="text-[10px] text-muted-foreground">Quality</p>
            </div>
            <div className="text-center p-2 bg-secondary/50 rounded-sm">
              <p className="font-mono text-lg font-semibold">{data?.issues_by_category?.compliance ?? 0}</p>
              <p className="text-[10px] text-muted-foreground">Compliance</p>
            </div>
            <div className="text-center p-2 bg-secondary/50 rounded-sm">
              <p className="font-mono text-lg font-semibold">{data?.issues_by_category?.sentiment ?? 0}</p>
              <p className="text-[10px] text-muted-foreground">Sentiment</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabbed Analysis */}
      <Tabs defaultValue="quality" className="w-full">
        <TabsList className="w-full grid grid-cols-3 h-8 bg-secondary">
          <TabsTrigger value="quality" className="text-xs h-7 gap-1 data-[state=active]:bg-card">
            <HiShieldCheck className="w-3.5 h-3.5" /> Quality
          </TabsTrigger>
          <TabsTrigger value="sentiment" className="text-xs h-7 gap-1 data-[state=active]:bg-card">
            <HiSignal className="w-3.5 h-3.5" /> Sentiment
          </TabsTrigger>
          <TabsTrigger value="operations" className="text-xs h-7 gap-1 data-[state=active]:bg-card">
            <HiWrench className="w-3.5 h-3.5" /> Operations
          </TabsTrigger>
        </TabsList>

        <TabsContent value="quality" className="mt-3">
          <Card className="border border-border bg-card">
            <CardContent className="p-3 space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center p-2 bg-secondary/50 rounded-sm">
                  <p className="text-xs text-muted-foreground mb-0.5">Rating</p>
                  <p className="text-sm font-semibold">{qualitySummary?.overall_rating ?? 'N/A'}</p>
                </div>
                <div className="text-center p-2 bg-secondary/50 rounded-sm">
                  <p className="text-xs text-muted-foreground mb-0.5">Script Score</p>
                  <p className="font-mono text-sm font-semibold">{qualitySummary?.script_deviation_score ?? 0}%</p>
                </div>
                <div className="text-center p-2 bg-secondary/50 rounded-sm">
                  <p className="text-xs text-muted-foreground mb-0.5">Compliance Flags</p>
                  <p className="font-mono text-sm font-semibold">{qualitySummary?.compliance_flags_count ?? 0}</p>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold mb-1.5">Key Findings</p>
                <ul className="space-y-1">
                  {Array.isArray(qualitySummary?.key_findings) ? qualitySummary.key_findings.map((f, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-xs text-foreground/80">
                      <HiCheckCircle className="w-3.5 h-3.5 text-blue-400 flex-shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  )) : <li className="text-xs text-muted-foreground">No findings available</li>}
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sentiment" className="mt-3">
          <Card className="border border-border bg-card">
            <CardContent className="p-3 space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center p-2 bg-secondary/50 rounded-sm">
                  <p className="text-xs text-muted-foreground mb-0.5">Sentiment</p>
                  <p className="text-sm font-semibold">{sentimentSummary?.overall_sentiment ?? 'N/A'}</p>
                </div>
                <div className="text-center p-2 bg-secondary/50 rounded-sm">
                  <p className="text-xs text-muted-foreground mb-0.5">CX Rating</p>
                  <p className="font-mono text-sm font-semibold">{sentimentSummary?.cx_rating ?? 0}/10</p>
                </div>
                <div className="text-center p-2 bg-secondary/50 rounded-sm">
                  <p className="text-xs text-muted-foreground mb-0.5">Frustration Pts</p>
                  <p className="font-mono text-sm font-semibold">{sentimentSummary?.frustration_points_count ?? 0}</p>
                </div>
              </div>
              {/* CX Rating bar */}
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-xs text-muted-foreground">CX Rating</span>
                  <span className="font-mono text-xs">{sentimentSummary?.cx_rating ?? 0}/10</span>
                </div>
                <Progress value={(sentimentSummary?.cx_rating ?? 0) * 10} className="h-2" />
              </div>
              <div>
                <p className="text-xs font-semibold mb-1.5">Key Findings</p>
                <ul className="space-y-1">
                  {Array.isArray(sentimentSummary?.key_findings) ? sentimentSummary.key_findings.map((f, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-xs text-foreground/80">
                      <HiCheckCircle className="w-3.5 h-3.5 text-purple-400 flex-shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  )) : <li className="text-xs text-muted-foreground">No findings available</li>}
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="operations" className="mt-3">
          <Card className="border border-border bg-card">
            <CardContent className="p-3 space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center p-2 bg-secondary/50 rounded-sm">
                  <p className="text-xs text-muted-foreground mb-0.5">Efficiency</p>
                  <p className="font-mono text-sm font-semibold">{opsSummary?.efficiency_score ?? 0}%</p>
                </div>
                <div className="text-center p-2 bg-secondary/50 rounded-sm">
                  <p className="text-xs text-muted-foreground mb-0.5">Resolution</p>
                  <p className="text-sm font-semibold">{opsSummary?.resolution_status ?? 'N/A'}</p>
                </div>
                <div className="text-center p-2 bg-secondary/50 rounded-sm">
                  <p className="text-xs text-muted-foreground mb-0.5">Bottlenecks</p>
                  <p className="font-mono text-sm font-semibold">{opsSummary?.bottlenecks_count ?? 0}</p>
                </div>
              </div>
              {/* Efficiency bar */}
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-xs text-muted-foreground">Efficiency Score</span>
                  <span className="font-mono text-xs">{opsSummary?.efficiency_score ?? 0}%</span>
                </div>
                <Progress value={opsSummary?.efficiency_score ?? 0} className="h-2" />
              </div>
              <div>
                <p className="text-xs font-semibold mb-1.5">Key Findings</p>
                <ul className="space-y-1">
                  {Array.isArray(opsSummary?.key_findings) ? opsSummary.key_findings.map((f, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-xs text-foreground/80">
                      <HiCheckCircle className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  )) : <li className="text-xs text-muted-foreground">No findings available</li>}
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Prioritized Issues */}
      {issues.length > 0 && (
        <Card className="border border-border bg-card">
          <CardHeader className="p-3 pb-2">
            <CardTitle className="text-sm font-semibold">Prioritized Issues ({issues.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            <Accordion type="single" collapsible className="space-y-1">
              {issues.map((issue, idx) => (
                <AccordionItem key={idx} value={`issue-${idx}`} className={`border-l-2 ${severityBorderColor(issue?.severity ?? '')} border rounded-sm bg-secondary/30`}>
                  <AccordionTrigger className="px-3 py-2 hover:no-underline">
                    <div className="flex items-center gap-2 text-left">
                      <span className="font-mono text-[10px] text-muted-foreground w-5">#{issue?.rank ?? idx + 1}</span>
                      <CategoryIcon category={issue?.category ?? ''} />
                      <span className="text-xs font-medium flex-1">{issue?.title ?? 'Untitled Issue'}</span>
                      <SeverityBadge severity={issue?.severity ?? 'Unknown'} />
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-3 pb-3">
                    <div className="space-y-2 ml-7">
                      <p className="text-xs text-foreground/80">{issue?.description ?? ''}</p>
                      {issue?.excerpt && (
                        <div className="bg-muted/50 border border-border rounded-sm p-2">
                          <p className="text-[10px] text-muted-foreground mb-0.5 uppercase tracking-wider font-semibold">Excerpt</p>
                          <p className="text-xs italic text-foreground/70">{issue.excerpt}</p>
                        </div>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <Card className="border border-border bg-card">
          <CardHeader className="p-3 pb-2">
            <div className="flex items-center gap-2">
              <HiArrowTrendingUp className="w-4 h-4 text-primary" />
              <CardTitle className="text-sm font-semibold">Recommendations</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            <ol className="space-y-1.5">
              {recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-foreground/80">
                  <span className="font-mono text-[10px] text-primary font-semibold w-4 flex-shrink-0 mt-0.5">{i + 1}.</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      {/* Alert Recommended Notice */}
      {data?.alert_recommended && (
        <div className="p-3 bg-amber-900/20 border border-amber-700/30 rounded-sm flex items-center gap-3">
          <HiBell className="w-5 h-5 text-amber-400 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-xs font-semibold text-amber-300">Alert Recommended</p>
            <p className="text-[10px] text-amber-400/70">This call has issues that warrant immediate team notification.</p>
          </div>
          {!alertStatus && (
            <Button
              size="sm"
              className="h-6 text-[10px] bg-amber-600 hover:bg-amber-700 text-white"
              onClick={() => onSendAlert(call)}
              disabled={activeAgentId === ALERT_DISPATCHER_AGENT_ID}
            >
              {activeAgentId === ALERT_DISPATCHER_AGENT_ID ? 'Sending...' : 'Send Now'}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Call History View ────────────────────────────────────
function CallHistoryView({
  calls,
  onSelectCall,
}: {
  calls: AnalyzedCall[]
  onSelectCall: (c: AnalyzedCall) => void
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [severityFilter, setSeverityFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sortField, setSortField] = useState<'date' | 'issues' | 'severity'>('date')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const severityOrder: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1, clean: 0 }

  const filteredCalls = calls
    .filter((c) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase()
        if (!c.callId.toLowerCase().includes(q) && !(c.data?.executive_summary ?? '').toLowerCase().includes(q)) return false
      }
      if (severityFilter !== 'all' && (c.data?.overall_severity ?? '').toLowerCase() !== severityFilter) return false
      if (categoryFilter !== 'all') {
        const cat = c.data?.issues_by_category
        if (categoryFilter === 'quality' && (cat?.quality ?? 0) === 0) return false
        if (categoryFilter === 'compliance' && (cat?.compliance ?? 0) === 0) return false
        if (categoryFilter === 'sentiment' && (cat?.sentiment ?? 0) === 0) return false
        if (categoryFilter === 'operations' && (cat?.operations ?? 0) === 0) return false
      }
      return true
    })
    .sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1
      if (sortField === 'date') return dir * (new Date(a.analyzedAt).getTime() - new Date(b.analyzedAt).getTime())
      if (sortField === 'issues') return dir * ((a.data?.total_issues_found ?? 0) - (b.data?.total_issues_found ?? 0))
      if (sortField === 'severity') {
        const sa = severityOrder[(a.data?.overall_severity ?? '').toLowerCase()] ?? 0
        const sb = severityOrder[(b.data?.overall_severity ?? '').toLowerCase()] ?? 0
        return dir * (sa - sb)
      }
      return 0
    })

  const handleSort = (field: 'date' | 'issues' | 'severity') => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  const SortIcon = ({ field }: { field: string }) => {
    if (sortField !== field) return null
    return sortDir === 'asc' ? <HiChevronUp className="w-3 h-3" /> : <HiChevronDown className="w-3 h-3" />
  }

  return (
    <div className="space-y-3">
      {/* Filter Bar */}
      <Card className="border border-border bg-card">
        <CardContent className="p-3">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 min-w-[180px]">
              <HiMagnifyingGlass className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input
                placeholder="Search by Call ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-8 text-xs bg-secondary border-border"
              />
            </div>
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="w-[120px] h-8 text-xs bg-secondary border-border">
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severity</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="clean">Clean</SelectItem>
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[120px] h-8 text-xs bg-secondary border-border">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="quality">Quality</SelectItem>
                <SelectItem value="compliance">Compliance</SelectItem>
                <SelectItem value="sentiment">Sentiment</SelectItem>
                <SelectItem value="operations">Operations</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="border border-border bg-card">
        <CardContent className="p-0">
          {filteredCalls.length === 0 ? (
            <div className="p-8 text-center">
              <HiFunnel className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No calls match your filters</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-[10px] uppercase tracking-wider h-8 cursor-pointer" onClick={() => handleSort('date')}>
                    <span className="flex items-center gap-1">Date <SortIcon field="date" /></span>
                  </TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider h-8">Call ID</TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider h-8 cursor-pointer" onClick={() => handleSort('issues')}>
                    <span className="flex items-center gap-1">Issues <SortIcon field="issues" /></span>
                  </TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider h-8 cursor-pointer" onClick={() => handleSort('severity')}>
                    <span className="flex items-center gap-1">Severity <SortIcon field="severity" /></span>
                  </TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider h-8">Categories</TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider h-8 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCalls.map((call) => (
                  <TableRow key={call.id} className="cursor-pointer hover:bg-secondary/50" onClick={() => onSelectCall(call)}>
                    <TableCell className="text-xs font-mono py-2">{formatTimestamp(call.analyzedAt)}</TableCell>
                    <TableCell className="text-xs font-mono py-2 font-semibold">{call.callId}</TableCell>
                    <TableCell className="text-xs font-mono py-2">{call.data?.total_issues_found ?? 0}</TableCell>
                    <TableCell className="py-2"><SeverityBadge severity={call.data?.overall_severity ?? 'Unknown'} /></TableCell>
                    <TableCell className="py-2">
                      <div className="flex gap-1">
                        {(call.data?.issues_by_category?.quality ?? 0) > 0 && <HiShieldCheck className="w-3.5 h-3.5 text-blue-400" />}
                        {(call.data?.issues_by_category?.compliance ?? 0) > 0 && <HiExclamationTriangle className="w-3.5 h-3.5 text-amber-400" />}
                        {(call.data?.issues_by_category?.sentiment ?? 0) > 0 && <HiSignal className="w-3.5 h-3.5 text-purple-400" />}
                        {(call.data?.issues_by_category?.operations ?? 0) > 0 && <HiWrench className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                    </TableCell>
                    <TableCell className="py-2 text-right">
                      <Button variant="ghost" size="sm" className="h-6 text-[10px]">
                        <HiEye className="w-3 h-3 mr-1" /> View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ─── Alert Settings View ──────────────────────────────────
function AlertSettingsView({
  settings,
  onUpdate,
}: {
  settings: AlertSettings
  onUpdate: (s: AlertSettings) => void
}) {
  const sampleAlert = `--- RETELL CALL MONITOR ALERT ---
Severity: Critical
Call ID: CALL-2024-0847
Issues Found: 6
Top Issue: Missing Identity Verification (Compliance)

Summary: Customer reported being charged twice. Agent failed to verify account before processing refund, violating compliance protocol SEC-204.

Action Required: Immediate review and retraining.
Channel: ${settings.slackChannel || '#call-alerts'}`

  return (
    <div className="space-y-4 max-w-2xl">
      <Card className="border border-border bg-card">
        <CardHeader className="p-3 pb-2">
          <div className="flex items-center gap-2">
            <HiPaperAirplane className="w-4 h-4 text-primary" />
            <CardTitle className="text-sm font-semibold">Slack Alert Configuration</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-3 pt-0 space-y-4">
          <div>
            <Label htmlFor="slack-channel" className="text-xs font-medium mb-1 block">Slack Channel</Label>
            <Input
              id="slack-channel"
              placeholder="#call-alerts"
              value={settings.slackChannel}
              onChange={(e) => onUpdate({ ...settings, slackChannel: e.target.value })}
              className="h-8 text-xs bg-secondary border-border"
            />
            <p className="text-[10px] text-muted-foreground mt-1">Include the # prefix (e.g., #call-alerts)</p>
          </div>
        </CardContent>
      </Card>

      <Card className="border border-border bg-card">
        <CardHeader className="p-3 pb-2">
          <CardTitle className="text-sm font-semibold">Severity Thresholds</CardTitle>
          <p className="text-[10px] text-muted-foreground">Auto-suggest alerts for these severity levels</p>
        </CardHeader>
        <CardContent className="p-3 pt-0 space-y-3">
          {[
            { key: 'critical' as const, label: 'Critical', color: 'text-red-500' },
            { key: 'high' as const, label: 'High', color: 'text-amber-500' },
            { key: 'medium' as const, label: 'Medium', color: 'text-purple-500' },
            { key: 'low' as const, label: 'Low', color: 'text-blue-500' },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${item.color.replace('text-', 'bg-')}`} />
                <Label htmlFor={`threshold-${item.key}`} className="text-xs cursor-pointer">{item.label}</Label>
              </div>
              <Switch
                id={`threshold-${item.key}`}
                checked={settings.thresholds[item.key]}
                onCheckedChange={(checked) =>
                  onUpdate({
                    ...settings,
                    thresholds: { ...settings.thresholds, [item.key]: checked },
                  })
                }
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border border-border bg-card">
        <CardHeader className="p-3 pb-2">
          <CardTitle className="text-sm font-semibold">Alert Format Preview</CardTitle>
        </CardHeader>
        <CardContent className="p-3 pt-0">
          <pre className="bg-muted/50 border border-border rounded-sm p-3 text-xs font-mono whitespace-pre-wrap text-foreground/80 leading-relaxed">{sampleAlert}</pre>
        </CardContent>
      </Card>

      {/* Agent Info */}
      <Card className="border border-border bg-card">
        <CardHeader className="p-3 pb-2">
          <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Alert Dispatcher Agent</CardTitle>
        </CardHeader>
        <CardContent className="p-3 pt-0 space-y-1">
          <p className="text-xs text-foreground/80">Sends Slack alerts when critical or high-severity issues are detected.</p>
          <p className="text-[10px] text-muted-foreground">Tools: SLACK_CHAT_POST_MESSAGE, SLACK_FIND_CHANNELS</p>
          <p className="text-[10px] text-muted-foreground font-mono">Agent ID: {ALERT_DISPATCHER_AGENT_ID}</p>
        </CardContent>
      </Card>
    </div>
  )
}

// ─── Main Page Component ──────────────────────────────────
export default function Page() {
  // Navigation state
  const [activeView, setActiveView] = useState<ViewType>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  // Data state
  const [calls, setCalls] = useState<AnalyzedCall[]>([])
  const [selectedCall, setSelectedCall] = useState<AnalyzedCall | null>(null)
  const [sampleMode, setSampleMode] = useState(false)

  // Analysis state
  const [analyzeDialogOpen, setAnalyzeDialogOpen] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisError, setAnalysisError] = useState('')

  // Alert state
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [alertStatus, setAlertStatus] = useState('')
  const [alertError, setAlertError] = useState('')
  const [alertSettings, setAlertSettings] = useState<AlertSettings>({
    slackChannel: '#call-alerts',
    thresholds: { critical: true, high: true, medium: false, low: false },
  })

  // Timestamp state (avoid Date in render)
  const [lastSync, setLastSync] = useState('')
  useEffect(() => {
    setLastSync(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }))
  }, [calls])

  // Determine displayed calls
  const displayedCalls = sampleMode && calls.length === 0 ? SAMPLE_CALLS : calls

  // Handle call selection
  const handleSelectCall = useCallback((call: AnalyzedCall) => {
    setSelectedCall(call)
    setActiveView('detail')
    setAlertStatus('')
    setAlertError('')
  }, [])

  // Handle analysis
  const handleAnalyze = useCallback(async () => {
    if (!transcript.trim()) return
    setIsAnalyzing(true)
    setAnalysisError('')
    setActiveAgentId(MANAGER_AGENT_ID)

    try {
      const result = await callAIAgent(
        `Analyze this call transcript for quality, compliance, sentiment, and operational issues:\n\n${transcript}`,
        MANAGER_AGENT_ID
      )

      if (result.success) {
        let data = result?.response?.result
        if (typeof data === 'string') {
          try { data = JSON.parse(data) } catch { /* keep as-is */ }
        }

        if (data && typeof data === 'object') {
          const callId = (data as CallAnalysisResult)?.call_id || generateCallId()
          const newCall: AnalyzedCall = {
            id: `call-${Date.now()}`,
            callId,
            transcript: transcript.slice(0, 500),
            analyzedAt: new Date().toISOString(),
            data: data as CallAnalysisResult,
          }
          setCalls((prev) => [newCall, ...prev])
          setTranscript('')
          setAnalyzeDialogOpen(false)
          setSelectedCall(newCall)
          setActiveView('detail')
        } else {
          setAnalysisError('Unexpected response format from the analysis agent.')
        }
      } else {
        setAnalysisError(result?.error ?? 'Analysis failed. Please try again.')
      }
    } catch (err) {
      setAnalysisError('Network error. Please check your connection and try again.')
    } finally {
      setIsAnalyzing(false)
      setActiveAgentId(null)
    }
  }, [transcript])

  // Handle send alert
  const handleSendAlert = useCallback(async (call: AnalyzedCall) => {
    const channel = alertSettings.slackChannel || '#call-alerts'
    setAlertStatus('')
    setAlertError('')
    setActiveAgentId(ALERT_DISPATCHER_AGENT_ID)

    const issues = Array.isArray(call.data?.prioritized_issues) ? call.data.prioritized_issues : []
    const issuesSummary = issues.slice(0, 3).map((i) => `${i?.title ?? 'Unknown'} (${i?.severity ?? 'Unknown'})`).join(', ')

    try {
      const alertResult = await callAIAgent(
        `Send a Slack alert to channel ${channel} with this issue report: Call ID: ${call.callId}, Severity: ${call.data?.overall_severity ?? 'Unknown'}, Total Issues: ${call.data?.total_issues_found ?? 0}, Top Issues: ${issuesSummary}. Executive Summary: ${call.data?.executive_summary ?? 'No summary'}`,
        ALERT_DISPATCHER_AGENT_ID
      )

      if (alertResult.success) {
        let alertData = alertResult?.response?.result
        if (typeof alertData === 'string') {
          try { alertData = JSON.parse(alertData) } catch { /* keep as-is */ }
        }
        const ad = alertData as AlertResult | undefined
        if (ad?.alert_sent) {
          setAlertStatus(`Alert sent to ${ad?.channel ?? channel} at ${ad?.timestamp ?? 'now'}`)
        } else {
          setAlertStatus(`Alert dispatched. Status: ${ad?.status ?? 'sent'}`)
        }
      } else {
        setAlertError(alertResult?.error ?? 'Failed to send alert. Please try again.')
      }
    } catch {
      setAlertError('Network error while sending alert.')
    } finally {
      setActiveAgentId(null)
    }
  }, [alertSettings.slackChannel])

  // Navigate back from detail
  const handleBack = useCallback(() => {
    setSelectedCall(null)
    setActiveView('dashboard')
    setAlertStatus('')
    setAlertError('')
  }, [])

  return (
    <ErrorBoundary>
      <div className="flex h-screen bg-background text-foreground font-sans overflow-hidden" style={{ lineHeight: '1.3', letterSpacing: '0em' }}>
        {/* Sidebar */}
        <AppSidebar
          activeView={activeView === 'detail' ? 'dashboard' : activeView}
          onNavigate={(v) => { setActiveView(v); setSelectedCall(null); setAlertStatus(''); setAlertError('') }}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        />

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Header */}
          <header className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-card flex-shrink-0">
            <div className="flex items-center gap-3">
              <h1 className="text-sm font-semibold tracking-tight">Retell Call Monitor</h1>
              {activeAgentId && (
                <div className="flex items-center gap-1.5 px-2 py-0.5 bg-primary/10 rounded-sm">
                  <HiArrowPath className="w-3 h-3 text-primary animate-spin" />
                  <span className="text-[10px] text-primary font-medium">
                    {activeAgentId === MANAGER_AGENT_ID ? 'Analyzing...' : 'Dispatching Alert...'}
                  </span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              {/* Sample Data Toggle */}
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-[10px] text-muted-foreground cursor-pointer">Sample Data</Label>
                <Switch
                  id="sample-toggle"
                  checked={sampleMode}
                  onCheckedChange={setSampleMode}
                />
              </div>
              <Separator orientation="vertical" className="h-5" />
              <span className="text-[10px] text-muted-foreground font-mono">{lastSync ? `Sync ${lastSync}` : ''}</span>
              <Dialog open={analyzeDialogOpen} onOpenChange={setAnalyzeDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="h-7 text-xs gap-1">
                    <HiPlus className="w-3.5 h-3.5" />
                    Analyze Calls
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg bg-card border-border">
                  <DialogHeader>
                    <DialogTitle className="text-sm font-semibold flex items-center gap-2">
                      <HiDocumentText className="w-4 h-4 text-primary" />
                      Analyze Call Transcript
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="transcript-input" className="text-xs font-medium mb-1 block">Paste Call Transcript</Label>
                      <Textarea
                        id="transcript-input"
                        placeholder="Paste the full call transcript here. Include both agent and customer dialogue..."
                        value={transcript}
                        onChange={(e) => setTranscript(e.target.value)}
                        rows={12}
                        className="text-xs bg-secondary border-border resize-none font-mono"
                        disabled={isAnalyzing}
                      />
                    </div>
                    {analysisError && (
                      <div className="p-2 bg-red-900/30 border border-red-700/30 rounded-sm text-xs text-red-400 flex items-center gap-2">
                        <HiExclamationTriangle className="w-4 h-4 flex-shrink-0" />
                        <span>{analysisError}</span>
                      </div>
                    )}
                    {isAnalyzing && <AnalysisSkeleton />}
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => { setAnalyzeDialogOpen(false); setTranscript(''); setAnalysisError('') }}
                        disabled={isAnalyzing}
                        className="h-7 text-xs"
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleAnalyze}
                        disabled={!transcript.trim() || isAnalyzing}
                        className="h-7 text-xs gap-1"
                      >
                        {isAnalyzing ? (
                          <><HiArrowPath className="w-3.5 h-3.5 animate-spin" /> Analyzing...</>
                        ) : (
                          <><HiMagnifyingGlass className="w-3.5 h-3.5" /> Analyze</>
                        )}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </header>

          {/* Content Area */}
          <ScrollArea className="flex-1">
            <div className="p-4">
              {activeView === 'dashboard' && (
                <DashboardView
                  calls={displayedCalls}
                  onSelectCall={handleSelectCall}
                  onOpenAnalyze={() => setAnalyzeDialogOpen(true)}
                  sampleMode={sampleMode}
                />
              )}

              {activeView === 'detail' && selectedCall && (
                <CallDetailView
                  call={selectedCall}
                  onBack={handleBack}
                  alertSettings={alertSettings}
                  activeAgentId={activeAgentId}
                  onSendAlert={handleSendAlert}
                  alertStatus={alertStatus}
                  alertError={alertError}
                />
              )}

              {activeView === 'history' && (
                <CallHistoryView
                  calls={displayedCalls}
                  onSelectCall={handleSelectCall}
                />
              )}

              {activeView === 'settings' && (
                <AlertSettingsView
                  settings={alertSettings}
                  onUpdate={setAlertSettings}
                />
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </ErrorBoundary>
  )
}
