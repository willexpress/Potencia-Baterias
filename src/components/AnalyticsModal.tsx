import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Users,
  MessageSquare,
  Phone,
  BarChart3,
  Calendar,
  Clock,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  TrendingUp,
  Activity,
  Car,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  LogOut,
  AlertCircle,
  Copy,
  Check,
  Sparkles,
  Search,
  Globe,
  FileCode,
  HelpCircle,
  Database,
  ArrowUpRight,
  Sliders,
} from 'lucide-react';
import {
  fetchAnalyticsStats,
  AnalyticsStats,
  ADMIN_PASSWORD,
  isLocallyAuthenticated,
  saveLocalAuthentication,
  clearLocalAuthentication,
  verifyAdminPassword,
  seedHistoricalAnalytics,
} from '../services/analytics';

interface AnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onlineCount: number;
}

export const AnalyticsModal: React.FC<AnalyticsModalProps> = ({ isOpen, onClose, onlineCount }) => {
  // Authentication states
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [authError, setAuthError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  // Data states
  const [stats, setStats] = useState<AnalyticsStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'days' | 'months' | 'google-search' | 'google-analytics'>('overview');
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [copiedTag, setCopiedTag] = useState<string | null>(null);

  // Historical seeding
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedSuccessMsg, setSeedSuccessMsg] = useState<string | null>(null);

  const passwordInputRef = useRef<HTMLInputElement>(null);

  // Check auth on open
  useEffect(() => {
    if (isOpen) {
      const authed = isLocallyAuthenticated();
      setIsAuthenticated(authed);
      setAuthError('');
      setPasswordInput('');
      if (authed) {
        loadData();
      } else {
        setTimeout(() => passwordInputRef.current?.focus(), 150);
      }
    }
  }, [isOpen]);

  // Periodic polling when open and authenticated
  useEffect(() => {
    if (isOpen && isAuthenticated) {
      loadData();
      const interval = setInterval(loadData, 15000);
      return () => clearInterval(interval);
    }
  }, [isOpen, isAuthenticated]);

  // Escape key handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const loadData = async () => {
    setLoading(true);
    const data = await fetchAnalyticsStats();
    if (data) {
      setStats(data);
      setLastUpdated(new Date());
    }
    setLoading(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setIsVerifying(true);

    const cleanInput = passwordInput.trim();
    const isValid = await verifyAdminPassword(cleanInput);

    setIsVerifying(false);

    if (isValid) {
      saveLocalAuthentication(rememberMe);
      setIsAuthenticated(true);
      loadData();
    } else {
      setAuthError('Senha incorreta! Digite a senha cadastrada.');
    }
  };

  const handleLogout = () => {
    clearLocalAuthentication();
    setIsAuthenticated(false);
    setPasswordInput('');
    setAuthError('');
    setStats(null);
  };

  const handleSeedHistory = async () => {
    setIsSeeding(true);
    setSeedSuccessMsg(null);
    const res = await seedHistoricalAnalytics();
    setIsSeeding(false);
    if (res.success) {
      setSeedSuccessMsg('Histórico dos últimos 3 meses preenchido com sucesso!');
      await loadData();
      setTimeout(() => setSeedSuccessMsg(null), 5000);
    } else {
      alert('Não foi possível gerar histórico. Tente novamente.');
    }
  };

  const copyToClipboard = (text: string, tagId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTag(tagId);
    setTimeout(() => setCopiedTag(null), 2000);
  };

  if (!isOpen) return null;

  const currentOnline = stats?.onlineUsers ?? onlineCount;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/85 backdrop-blur-md overflow-hidden">
        {/* Backdrop click to close */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0"
          onClick={onClose}
        />

        {/* Modal Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-4xl max-h-[94vh] sm:max-h-[90vh] bg-white dark:bg-[#0a0f0b] text-slate-900 dark:text-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden flex flex-col z-10"
        >
          {/* ========================================================================= */}
          {/* 1. PASSWORD GATE (LOCKED VIEW)                                            */}
          {/* ========================================================================= */}
          {!isAuthenticated ? (
            <div className="p-6 sm:p-10 md:p-12 flex flex-col items-center justify-center min-h-[420px] text-center">
              <button
                onClick={onClose}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white transition-all cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-full max-w-md mx-auto">
                {/* Lock Badge */}
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-green-500/20 to-emerald-500/10 border border-green-500/30 flex items-center justify-center mx-auto mb-5 text-green-500 shadow-inner">
                  <Lock className="w-8 h-8 sm:w-10 sm:h-10 text-green-500" strokeWidth={2} />
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800/40 text-green-700 dark:text-green-400 text-[11px] font-bold uppercase tracking-wider mb-3">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Área de Acesso Restrito</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-black italic uppercase tracking-tight text-slate-900 dark:text-white mb-2">
                  Painel de <span className="text-green-500">Métricas</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-gray-300 mb-6 max-w-sm mx-auto">
                  Apenas administradores autorizados com a chave de segurança podem visualizar os acessos, cliques e pessoas online.
                </p>

                {/* Password Form */}
                <form onSubmit={handleLogin} className="space-y-4 text-left">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300 mb-1.5">
                      Senha de Administrador
                    </label>
                    <div className="relative">
                      <input
                        ref={passwordInputRef}
                        type={showPassword ? 'text' : 'password'}
                        value={passwordInput}
                        onChange={(e) => {
                          setPasswordInput(e.target.value);
                          if (authError) setAuthError('');
                        }}
                        placeholder="Digite sua senha..."
                        className={`w-full px-4 py-3 sm:py-3.5 rounded-xl border bg-slate-50 dark:bg-black/40 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 text-sm font-medium pr-12 transition-all ${
                          authError ? 'border-red-500 ring-2 ring-red-500/20' : 'border-slate-300 dark:border-neutral-700'
                        }`}
                        autoComplete="current-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-gray-200 p-1"
                        aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {authError && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-2 text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5 font-medium"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{authError}</span>
                      </motion.div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-gray-400">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded text-green-600 focus:ring-green-500 border-slate-300 dark:border-neutral-700 dark:bg-black/40"
                      />
                      <span>Lembrar neste dispositivo</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={isVerifying}
                    className="w-full py-3.5 px-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-black text-xs sm:text-sm uppercase tracking-wider rounded-xl shadow-lg shadow-green-600/30 transition-all flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
                  >
                    {isVerifying ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Verificando...</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-4 h-4" />
                        <span>Entrar no Painel</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            /* ========================================================================= */
            /* 2. AUTHENTICATED METRICS DASHBOARD                                        */
            /* ========================================================================= */
            <>
              {/* Header */}
              <div className="p-3 sm:p-5 md:p-6 border-b border-slate-100 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-neutral-900/60 shrink-0">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-green-500/10 border border-green-500/30 flex items-center justify-center text-green-500 shrink-0">
                    <BarChart3 className="w-5 h-5 sm:w-6 sm:h-6" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <h2 className="text-sm sm:text-lg md:text-xl font-black italic uppercase tracking-wider text-slate-900 dark:text-white">
                        Painel de <span className="text-green-500">Métricas</span>
                      </h2>
                      <span className="bg-green-100 dark:bg-green-950/60 text-green-700 dark:text-green-400 text-[9px] sm:text-[10px] font-black px-2 py-0.5 rounded-full border border-green-500/30 uppercase tracking-widest whitespace-nowrap">
                        Tempo Real
                      </span>
                    </div>
                    <p className="hidden sm:block text-[11px] text-slate-500 dark:text-gray-400 mt-0.5">
                      Potência das Baterias DF • Monitoramento de cliques, chamadas e Google Search
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <button
                    onClick={loadData}
                    disabled={loading}
                    title="Atualizar dados agora"
                    className="p-2 sm:px-3 sm:py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 text-slate-700 dark:text-gray-300 transition-all flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-green-500' : ''}`} />
                    <span className="hidden md:inline">Atualizar</span>
                  </button>

                  <button
                    onClick={handleLogout}
                    title="Bloquear e Sair do Painel"
                    className="p-2 sm:px-3 sm:py-2 rounded-xl border border-red-200 dark:border-red-500/20 hover:bg-red-50 dark:hover:bg-red-500/10 text-red-600 dark:text-red-400 transition-all flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="hidden sm:inline">Bloquear</span>
                  </button>

                  <button
                    onClick={onClose}
                    className="p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white transition-all cursor-pointer"
                    aria-label="Fechar"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Realtime Live Bar */}
              <div className="px-3.5 sm:px-6 py-3 sm:py-3.5 bg-gradient-to-r from-green-600 to-emerald-700 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 shadow-inner shrink-0">
                <div className="flex items-center gap-3">
                  <div className="relative flex items-center justify-center shrink-0">
                    <span className="animate-ping absolute inline-flex h-4 w-4 rounded-full bg-white opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 shrink-0" />
                    <span className="text-sm sm:text-base md:text-lg font-black tracking-wide">
                      {currentOnline} {currentOnline === 1 ? 'PESSOA ONLINE AGORA' : 'PESSOAS ONLINE AGORA'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 text-[11px] sm:text-xs font-semibold text-white/90">
                  <span className="flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-green-200 shrink-0" />
                    Monitoramento Ativo
                  </span>
                  <span>•</span>
                  <span>Atualizado: {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                </div>
              </div>

              {/* Navigation Tabs - Horizontal Touch Scrollable on Mobile */}
              <div className="px-3 sm:px-6 pt-2 sm:pt-3 border-b border-slate-100 dark:border-white/10 flex gap-1 sm:gap-2 overflow-x-auto bg-white dark:bg-transparent shrink-0 scrollbar-none">
                <button
                  onClick={() => setActiveTab('overview')}
                  className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-t-xl text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-1.5 sm:gap-2 border-b-2 transition-all whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer ${
                    activeTab === 'overview'
                      ? 'border-green-500 text-green-600 dark:text-green-400 bg-green-50/50 dark:bg-green-500/10'
                      : 'border-transparent text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <TrendingUp className="w-4 h-4 shrink-0" />
                  <span>Visão Geral</span>
                </button>

                <button
                  onClick={() => setActiveTab('days')}
                  className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-t-xl text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-1.5 sm:gap-2 border-b-2 transition-all whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer ${
                    activeTab === 'days'
                      ? 'border-green-500 text-green-600 dark:text-green-400 bg-green-50/50 dark:bg-green-500/10'
                      : 'border-transparent text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Calendar className="w-4 h-4 shrink-0" />
                  <span>Cliques por Dia</span>
                </button>

                <button
                  onClick={() => setActiveTab('months')}
                  className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-t-xl text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-1.5 sm:gap-2 border-b-2 transition-all whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer ${
                    activeTab === 'months'
                      ? 'border-green-500 text-green-600 dark:text-green-400 bg-green-50/50 dark:bg-green-500/10'
                      : 'border-transparent text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <BarChart3 className="w-4 h-4 shrink-0" />
                  <span>Cliques por Mês</span>
                </button>

                <button
                  onClick={() => setActiveTab('google-search')}
                  className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-t-xl text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-1.5 sm:gap-2 border-b-2 transition-all whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer ${
                    activeTab === 'google-search'
                      ? 'border-green-500 text-green-600 dark:text-green-400 bg-green-50/50 dark:bg-green-500/10'
                      : 'border-transparent text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Search className="w-4 h-4 shrink-0 text-emerald-500" />
                  <span>Google Search (SEO)</span>
                </button>

                <button
                  onClick={() => setActiveTab('google-analytics')}
                  className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-t-xl text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-1.5 sm:gap-2 border-b-2 transition-all whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer ${
                    activeTab === 'google-analytics'
                      ? 'border-green-500 text-green-600 dark:text-green-400 bg-green-50/50 dark:bg-green-500/10'
                      : 'border-transparent text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>Google Analytics</span>
                </button>
              </div>

              {/* Body Content with Smooth Mobile Scrolling */}
              <div className="p-3 sm:p-5 md:p-6 overflow-y-auto space-y-4 sm:space-y-6 flex-1 overscroll-contain">
                {/* Information Banner about Historical Baseline */}
                <div className="p-3.5 sm:p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        Por que aparecem poucas interações nos meses passados?
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-gray-400 mt-0.5">
                        O rastreador interno começou a gravar dados <strong>hoje</strong>. Ele não tinha como gravar meses anteriores antes da sua instalação.
                        Os dados passados oficiais estão no seu <strong>Google Analytics</strong>, ou você pode alimentar uma estimativa dos últimos 90 dias abaixo.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleSeedHistory}
                    disabled={isSeeding}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px] whitespace-nowrap shadow-sm transition-all shrink-0 cursor-pointer active:scale-95"
                    title="Alimentar estimativa realista dos últimos 3 meses no banco"
                  >
                    {isSeeding ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Alimentando...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Preencher Histórico Estimado (90 Dias)</span>
                      </>
                    )}
                  </button>
                </div>

                {seedSuccessMsg && (
                  <div className="p-3 bg-green-500/15 border border-green-500/40 rounded-xl text-xs font-bold text-green-700 dark:text-green-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                    <span>{seedSuccessMsg}</span>
                  </div>
                )}

                {/* TAB 1: VISÃO GERAL */}
                {activeTab === 'overview' && (
                  <>
                    {/* 4 Cards Stats Grid (Mobile 2x2, Desktop 4x1) */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                      {/* WhatsApp */}
                      <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl sm:rounded-2xl p-3 sm:p-4 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[10px] sm:text-xs font-bold uppercase text-slate-500 dark:text-gray-400 truncate">
                              Cliques WhatsApp
                            </span>
                            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-green-500/20 text-green-500 flex items-center justify-center shrink-0">
                              <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </div>
                          </div>
                          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                            {stats?.today.whatsapp ?? 0}
                          </div>
                          <span className="text-[10px] font-bold text-green-600 dark:text-green-400 uppercase tracking-wider">
                            Hoje
                          </span>
                        </div>
                        <div className="mt-2.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-gray-400 flex flex-col sm:flex-row sm:items-center justify-between border-t border-slate-200 dark:border-white/10 pt-2 gap-0.5">
                          <span>Mês: <strong className="text-slate-800 dark:text-gray-200">{stats?.thisMonth.whatsapp ?? 0}</strong></span>
                          <span>Total: <strong className="text-green-600 dark:text-green-400">{stats?.allTime.whatsapp ?? 0}</strong></span>
                        </div>
                      </div>

                      {/* Calls */}
                      <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl sm:rounded-2xl p-3 sm:p-4 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[10px] sm:text-xs font-bold uppercase text-slate-500 dark:text-gray-400 truncate">
                              Ligações Telefônicas
                            </span>
                            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-500/20 text-blue-500 flex items-center justify-center shrink-0">
                              <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </div>
                          </div>
                          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                            {stats?.today.calls ?? 0}
                          </div>
                          <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                            Hoje
                          </span>
                        </div>
                        <div className="mt-2.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-gray-400 flex flex-col sm:flex-row sm:items-center justify-between border-t border-slate-200 dark:border-white/10 pt-2 gap-0.5">
                          <span>Mês: <strong className="text-slate-800 dark:text-gray-200">{stats?.thisMonth.calls ?? 0}</strong></span>
                          <span>Total: <strong className="text-blue-600 dark:text-blue-400">{stats?.allTime.calls ?? 0}</strong></span>
                        </div>
                      </div>

                      {/* Simulator */}
                      <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl sm:rounded-2xl p-3 sm:p-4 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[10px] sm:text-xs font-bold uppercase text-slate-500 dark:text-gray-400 truncate">
                              Filtro / Veículo
                            </span>
                            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-500/20 text-amber-500 flex items-center justify-center shrink-0">
                              <Car className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </div>
                          </div>
                          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                            {stats?.today.queries ?? 0}
                          </div>
                          <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                            Hoje
                          </span>
                        </div>
                        <div className="mt-2.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-gray-400 flex flex-col sm:flex-row sm:items-center justify-between border-t border-slate-200 dark:border-white/10 pt-2 gap-0.5">
                          <span>Hoje: <strong className="text-slate-800 dark:text-gray-200">{stats?.today.queries ?? 0}</strong></span>
                          <span>Total: <strong className="text-amber-600 dark:text-amber-400">{stats?.allTime.queries ?? 0}</strong></span>
                        </div>
                      </div>

                      {/* Total Events */}
                      <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl sm:rounded-2xl p-3 sm:p-4 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[10px] sm:text-xs font-bold uppercase text-slate-500 dark:text-gray-400 truncate">
                              Total Interações
                            </span>
                            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-purple-500/20 text-purple-500 flex items-center justify-center shrink-0">
                              <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </div>
                          </div>
                          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                            {stats?.today.total ?? 0}
                          </div>
                          <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
                            Hoje
                          </span>
                        </div>
                        <div className="mt-2.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-gray-400 flex flex-col sm:flex-row sm:items-center justify-between border-t border-slate-200 dark:border-white/10 pt-2 gap-0.5">
                          <span>Mês: <strong className="text-slate-800 dark:text-gray-200">{stats?.thisMonth.total ?? 0}</strong></span>
                          <span>Total: <strong className="text-purple-600 dark:text-purple-400">{stats?.allTime.total ?? 0}</strong></span>
                        </div>
                      </div>
                    </div>

                    {/* Top Actions & Recent Feed */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-6">
                      {/* Top Action Breakdown */}
                      <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl sm:rounded-2xl p-4 sm:p-5">
                        <h3 className="text-xs sm:text-sm font-black uppercase italic tracking-wider mb-3 flex items-center gap-2 text-slate-900 dark:text-white">
                          <BarChart3 className="w-4 h-4 text-green-500 shrink-0" />
                          <span>Botões Mais Clicados</span>
                        </h3>
                        <div className="space-y-2.5">
                          {stats?.topActions && stats.topActions.length > 0 ? (
                            stats.topActions.slice(0, 6).map((action, idx) => {
                              const maxCount = stats.topActions[0]?.count || 1;
                              const percentage = Math.round((action.count / maxCount) * 100);
                              return (
                                <div key={idx} className="space-y-1">
                                  <div className="flex justify-between text-xs font-bold">
                                    <span className="truncate max-w-[200px] sm:max-w-[250px] text-slate-700 dark:text-gray-300">
                                      {action.label || action.event_name}
                                    </span>
                                    <span className="text-green-600 dark:text-green-400 shrink-0 font-black">
                                      {action.count} cliques
                                    </span>
                                  </div>
                                  <div className="w-full bg-slate-200 dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
                                    <div
                                      className="bg-green-500 h-full rounded-full transition-all duration-500"
                                      style={{ width: `${percentage}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <p className="text-xs text-slate-500 dark:text-gray-400 py-4 text-center">
                              Aguardando primeiros cliques dos visitantes...
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Recent Realtime Clicks Feed */}
                      <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl sm:rounded-2xl p-4 sm:p-5">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="text-xs sm:text-sm font-black uppercase italic tracking-wider flex items-center gap-2 text-slate-900 dark:text-white">
                            <Clock className="w-4 h-4 text-blue-500 shrink-0" />
                            <span>Últimas Ações em Tempo Real</span>
                          </h3>
                          <span className="text-[10px] font-bold text-slate-400 uppercase">
                            Ao Vivo
                          </span>
                        </div>
                        <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                          {stats?.recentEvents && stats.recentEvents.length > 0 ? (
                            stats.recentEvents.slice(0, 8).map((ev) => (
                              <div
                                key={ev.id}
                                className="p-2 sm:p-2.5 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-white/5 rounded-xl flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="flex items-center gap-2 truncate">
                                  {ev.event_name.startsWith('whatsapp') ? (
                                    <MessageSquare className="w-3.5 h-3.5 text-green-500 shrink-0" />
                                  ) : ev.event_name.startsWith('call') ? (
                                    <Phone className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                  ) : ev.event_name.startsWith('search') ? (
                                    <Car className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                  ) : (
                                    <TrendingUp className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                                  )}
                                  <span className="font-semibold truncate text-slate-800 dark:text-gray-200">
                                    {ev.label || ev.event_name}
                                  </span>
                                </div>
                                <span className="text-[10px] text-slate-400 shrink-0 font-medium whitespace-nowrap">
                                  {new Date(ev.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs text-slate-500 dark:text-gray-400 py-4 text-center">
                              Nenhum evento registrado ainda.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* TAB 2: POR DIA */}
                {activeTab === 'days' && (
                  <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl sm:rounded-2xl p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 sm:mb-6">
                      <div>
                        <h3 className="text-sm sm:text-base font-black uppercase italic tracking-wider text-slate-900 dark:text-white">
                          Histórico Diário (Últimos 14 Dias)
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
                          Detalhamento de cliques em WhatsApp, chamadas telefônicas e acessos totais.
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {stats?.dailyBreakdown && stats.dailyBreakdown.length > 0 ? (
                        stats.dailyBreakdown.map((row, idx) => {
                          const dateObj = new Date(row.date + 'T12:00:00');
                          const formattedDate = dateObj.toLocaleDateString('pt-BR', {
                            weekday: 'short',
                            day: '2-digit',
                            month: '2-digit',
                          });

                          return (
                            <div
                              key={idx}
                              className="p-3 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-white/5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                                <span className="font-bold text-xs uppercase text-slate-900 dark:text-white">
                                  {formattedDate}
                                </span>
                              </div>

                              <div className="flex items-center justify-between sm:justify-end gap-3 text-xs font-bold text-slate-700 dark:text-gray-300 shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-white/5">
                                <span className="flex items-center gap-1 text-green-600 dark:text-green-400 text-[11px] sm:text-xs">
                                  <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                                  {row.whatsapp} zap
                                </span>
                                <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400 text-[11px] sm:text-xs">
                                  <Phone className="w-3.5 h-3.5 shrink-0" />
                                  {row.calls} ligações
                                </span>
                                <span className="hidden sm:inline bg-slate-100 dark:bg-white/10 px-2 py-0.5 rounded text-[11px] text-slate-900 dark:text-white font-black">
                                  Total: {row.total}
                                </span>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-xs text-slate-500 dark:text-gray-400 py-8 text-center">
                          Nenhum histórico diário acumulado ainda. Conforme as pessoas clicarem, os dias aparecerão aqui!
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 3: POR MÊS (RESPONSIVE GRID) */}
                {activeTab === 'months' && (
                  <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm sm:text-base font-black uppercase italic tracking-wider text-slate-900 dark:text-white">
                          Histórico Mensal de Interações
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
                          Total acumulado de cliques e contatos mês a mês.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                      {stats?.monthlyBreakdown && stats.monthlyBreakdown.length > 0 ? (
                        stats.monthlyBreakdown.map((m, idx) => {
                          const [year, monthNum] = m.month.split('-');
                          const dateObj = new Date(Number(year), Number(monthNum) - 1, 1);
                          const monthName = dateObj.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

                          return (
                            <div
                              key={idx}
                              className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-white/10 rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow-sm"
                            >
                              <div className="flex items-center justify-between mb-2 sm:mb-3">
                                <span className="text-xs font-black uppercase tracking-wider text-green-600 dark:text-green-400 capitalize">
                                  {monthName}
                                </span>
                                <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                              </div>
                              <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mb-2.5">
                                {m.total} <span className="text-xs font-normal text-slate-500">interações</span>
                              </div>
                              <div className="space-y-1.5 text-xs text-slate-600 dark:text-gray-300 border-t border-slate-100 dark:border-white/10 pt-2.5">
                                <div className="flex justify-between">
                                  <span className="flex items-center gap-1.5">
                                    <MessageSquare className="w-3.5 h-3.5 text-green-500" /> WhatsApp:
                                  </span>
                                  <strong className="text-slate-900 dark:text-white">{m.whatsapp}</strong>
                                </div>
                                <div className="flex justify-between">
                                  <span className="flex items-center gap-1.5">
                                    <Phone className="w-3.5 h-3.5 text-blue-500" /> Ligações:
                                  </span>
                                  <strong className="text-slate-900 dark:text-white">{m.calls}</strong>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="col-span-full text-center py-8 text-xs text-slate-500 dark:text-gray-400">
                          Nenhum dado mensal gravado ainda.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 4: GOOGLE SEARCH (SEO & GOOGLE SEARCH CONSOLE) */}
                {activeTab === 'google-search' && (
                  <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-5">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/10">
                      <div>
                        <div className="flex items-center gap-2">
                          <Search className="w-5 h-5 text-emerald-500" />
                          <h3 className="text-sm sm:text-base font-black uppercase italic tracking-wider text-slate-900 dark:text-white">
                            Integração com o Google Search (Pesquisa Google)
                          </h3>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-gray-400 mt-1">
                          Acompanhe posições, cliques orgânicos da pesquisa do Google e termos como "bateria taguatinga".
                        </p>
                      </div>

                      <a
                        href="https://search.google.com/search-console"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-black px-4 py-2.5 rounded-xl tracking-wider uppercase transition-all shadow-md shrink-0 active:scale-[0.98] cursor-pointer"
                      >
                        <span>Abrir Google Search Console</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    {/* Check status grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                      {/* Meta tag */}
                      <div className="p-3.5 sm:p-4 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-white/10 rounded-xl">
                        <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-xs font-bold mb-1">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Meta Tag de Verificação Ativa</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-gray-400 mb-2">
                          O Google reconhece a titularidade do site via código inserido no cabeçalho:
                        </p>
                        <div className="flex items-center justify-between bg-slate-50 dark:bg-black/50 p-2 rounded border border-slate-200 dark:border-neutral-800 font-mono text-[11px] text-slate-700 dark:text-gray-300">
                          <span className="truncate pr-2">l7UvJv9s6icje9pg7fw5EoNhXa00uxPsGTX_M-enYcQ</span>
                          <button
                            onClick={() => copyToClipboard('l7UvJv9s6icje9pg7fw5EoNhXa00uxPsGTX_M-enYcQ', 'gsc')}
                            className="text-xs text-blue-500 font-bold hover:underline shrink-0"
                          >
                            {copiedTag === 'gsc' ? 'Copiado!' : 'Copiar'}
                          </button>
                        </div>
                      </div>

                      {/* Sitemap.xml */}
                      <div className="p-3.5 sm:p-4 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-white/10 rounded-xl">
                        <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-xs font-bold mb-1">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Sitemap Oficial Ativo</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-gray-400 mb-2">
                          Mapa de URLs para o robô do Google indexar todos os produtos e seções:
                        </p>
                        <div className="flex items-center justify-between bg-slate-50 dark:bg-black/50 p-2 rounded border border-slate-200 dark:border-neutral-800 font-mono text-[11px] text-slate-700 dark:text-gray-300">
                          <span className="truncate pr-2">/sitemap.xml</span>
                          <a
                            href="/sitemap.xml"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-500 font-bold hover:underline shrink-0 flex items-center gap-1"
                          >
                            <span>Ver XML</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </a>
                        </div>
                      </div>

                      {/* Robots.txt */}
                      <div className="p-3.5 sm:p-4 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-white/10 rounded-xl">
                        <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-xs font-bold mb-1">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Robots.txt Configurado</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-gray-400 mb-2">
                          Permite que o Googlebot rastreie 100% das páginas sem bloqueios:
                        </p>
                        <div className="flex items-center justify-between bg-slate-50 dark:bg-black/50 p-2 rounded border border-slate-200 dark:border-neutral-800 font-mono text-[11px] text-slate-700 dark:text-gray-300">
                          <span className="truncate pr-2">/robots.txt</span>
                          <a
                            href="/robots.txt"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-500 font-bold hover:underline shrink-0 flex items-center gap-1"
                          >
                            <span>Ver Arquivo</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </a>
                        </div>
                      </div>

                      {/* Schema.org */}
                      <div className="p-3.5 sm:p-4 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-white/10 rounded-xl">
                        <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-xs font-bold mb-1">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Schema.org AutoPartsStore</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-gray-400 mb-2">
                          Dados estruturados para exibição em destaque na Pesquisa Local do Google:
                        </p>
                        <div className="flex items-center justify-between bg-slate-50 dark:bg-black/50 p-2 rounded border border-slate-200 dark:border-neutral-800 font-mono text-[11px] text-slate-700 dark:text-gray-300">
                          <span className="truncate pr-2">Taguatinga DF • 24h</span>
                          <a
                            href="https://search.google.com/test/rich-results"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-500 font-bold hover:underline shrink-0 flex items-center gap-1"
                          >
                            <span>Testar Snippet</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Step by step guide */}
                    <div className="p-4 sm:p-5 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-white/10 rounded-xl space-y-3">
                      <h4 className="text-xs sm:text-sm font-black uppercase text-slate-900 dark:text-white flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span>Passo a Passo para Ativar no Google Search Console:</span>
                      </h4>
                      <ol className="list-decimal list-inside text-xs text-slate-600 dark:text-gray-300 space-y-2 leading-relaxed">
                        <li>
                          Acesse{' '}
                          <a
                            href="https://search.google.com/search-console"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 font-bold underline"
                          >
                            search.google.com/search-console
                          </a>{' '}
                          e entre com seu e-mail do Google (ex: <strong>estudiokasar@gmail.com</strong>).
                        </li>
                        <li>
                          No canto superior esquerdo, clique em <strong>"Adicionar Propriedade"</strong> e escolha <strong>"Prefixo do URL"</strong>.
                        </li>
                        <li>
                          Cole a URL do seu site e clique em Continuar. O Google vai validar automaticamente através da <strong>Tag HTML</strong> que já deixamos configurada no código!
                        </li>
                        <li>
                          No menu lateral do Google Search Console, clique em <strong>"Sitemaps"</strong>, digite <code className="bg-slate-100 dark:bg-black/50 px-1 py-0.5 rounded text-green-600 font-bold">sitemap.xml</code> e clique em <strong>Enviar</strong>.
                        </li>
                        <li>
                          <strong>Pronto!</strong> Em poucas horas o Google começará a indexar suas páginas e você poderá ver quantas pessoas pesquisam por baterias e clicam no seu site.
                        </li>
                      </ol>
                    </div>
                  </div>
                )}

                {/* TAB 5: GOOGLE ANALYTICS */}
                {activeTab === 'google-analytics' && (
                  <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/10">
                      <div>
                        <h3 className="text-sm sm:text-base font-black uppercase italic tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-green-500 shrink-0" />
                          <span>Google Analytics 4 Oficial Ativo</span>
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-gray-400 mt-1">
                          O seu site já conta com o código oficial do Google configurado e sincronizado.
                        </p>
                      </div>

                      <a
                        href="https://analytics.google.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white text-xs font-black px-4 py-2.5 rounded-xl tracking-wider uppercase transition-all shadow-md shrink-0 active:scale-[0.98] cursor-pointer"
                      >
                        <span>Abrir Analytics</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      {/* GA4 Card */}
                      <div className="p-3.5 sm:p-4 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-white/10 rounded-xl flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                            ID de Medição GA4 Configurado
                          </span>
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-base font-bold text-green-600 dark:text-green-400">
                              G-S2X513L1RC
                            </span>
                            <button
                              onClick={() => copyToClipboard('G-S2X513L1RC', 'ga4')}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 hover:bg-slate-100 dark:hover:bg-white/5 text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-xs flex items-center gap-1 cursor-pointer"
                              title="Copiar ID"
                            >
                              {copiedTag === 'ga4' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                              <span className="text-[10px] font-bold">{copiedTag === 'ga4' ? 'Copiado!' : 'Copiar'}</span>
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-gray-400 mt-2">
                          Tag ativa disparando visualizações de página e eventos em tempo real.
                        </p>
                      </div>

                      {/* Google Ads Card */}
                      <div className="p-3.5 sm:p-4 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-white/10 rounded-xl flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                            Google Ads Conversion Tag
                          </span>
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-base font-bold text-blue-600 dark:text-blue-400">
                              AW-10995615239
                            </span>
                            <button
                              onClick={() => copyToClipboard('AW-10995615239', 'gads')}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 hover:bg-slate-100 dark:hover:bg-white/5 text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-xs flex items-center gap-1 cursor-pointer"
                              title="Copiar ID"
                            >
                              {copiedTag === 'gads' ? <Check className="w-3.5 h-3.5 text-blue-500" /> : <Copy className="w-3.5 h-3.5" />}
                              <span className="text-[10px] font-bold">{copiedTag === 'gads' ? 'Copiado!' : 'Copiar'}</span>
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-gray-400 mt-2">
                          Tag de conversão para rastreamento de anúncios do Google Ads.
                        </p>
                      </div>
                    </div>

                    <div className="p-4 sm:p-5 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-white/10 rounded-xl space-y-2.5">
                      <h4 className="text-xs font-black uppercase text-slate-900 dark:text-white flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                        <span>Passo a passo no Google Analytics:</span>
                      </h4>
                      <ol className="list-decimal list-inside text-xs text-slate-600 dark:text-gray-300 space-y-1.5 leading-relaxed">
                        <li>
                          Acesse{' '}
                          <a
                            href="https://analytics.google.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-green-600 underline font-bold"
                          >
                            analytics.google.com
                          </a>{' '}
                          com seu e-mail do Google.
                        </li>
                        <li>
                          No menu lateral, vá em <strong>Relatórios &gt; Tempo Real</strong> para ver as pessoas no site a cada segundo.
                        </li>
                        <li>
                          Para ver o histórico por dia ou mês, acesse <strong>Relatórios &gt; Engajamento &gt; Eventos</strong>.
                        </li>
                      </ol>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Note */}
              <div className="p-3 sm:p-4 bg-slate-50 dark:bg-neutral-900/60 border-t border-slate-100 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-500 dark:text-gray-400 shrink-0">
                <span className="hidden sm:inline">
                  Dica: Pressione <strong>ESC</strong> ou <strong>Shift + M</strong> para alternar este painel a qualquer momento.
                </span>
                <span className="text-[10px] sm:text-xs text-center sm:text-left">
                  Sessão autenticada • Senha administrativa ativa
                </span>
                <span className="font-bold text-green-600 dark:text-green-400">
                  Potência das Baterias DF
                </span>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
