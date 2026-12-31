import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Cloud, CloudOff,
  CopyPlus,
  Edit3,
  FileBarChart2,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  Menu,
  Phone,
  Plus,
  Printer,
  Receipt,
  Settings,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  Wallet,
  X
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from './supabaseClient';
const DEFAULT_PROFILES = [
  { id: 'owner-1', full_name: 'ইসরাফিল হাসান (মালিক)', role: 'owner', pin_code: '1234' },
  { id: 'col-1', full_name: 'ম্যানেজার / কালেক্টর', role: 'collector', pin_code: '0000' },
]

const DEFAULT_SETTINGS = {
  business_name: 'Moktar Enterprise',
  owner_name: 'ইসরাফিল হাসান',
  owner_phone: '01700-000000',
  address: 'গাজীপুর, বাংলাদেশ',
  unit_rate: 10,
}



const formatMoney = (n) => `৳${Number(n || 0).toLocaleString('en-US')}`
const currentMonthStr = () => new Date().toISOString().slice(0, 7)

export default function App() {
const [authMeta, setAuthMeta] = useState({ session: null, role: null, lockScreen: () => {} });
const isOwner = authMeta.role === 'owner'; 
  // Persisted Profiles (supports PIN change)
  const [profiles, setProfiles] = useState(() => {
    const saved = localStorage.getItem('me_profiles')
    return saved ? JSON.parse(saved) : DEFAULT_PROFILES
  })

  // Persisted Session (auto-remember login across refresh)
  const [currentUser, setCurrentUser] = useState(() => {
    const savedId = sessionStorage.getItem('me_active_user_id') || localStorage.getItem('me_active_user_id')
    if (!savedId) return null
    const savedProfiles = localStorage.getItem('me_profiles')
    const list = savedProfiles ? JSON.parse(savedProfiles) : DEFAULT_PROFILES
    return list.find((p) => p.id === savedId) || null
  })

  // Persisted Settings (owner name, phone, business name, unit rate)
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('me_settings')
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS
  })

  const [selectedProfileId, setSelectedProfileId] = useState(profiles[0]?.id || DEFAULT_PROFILES[0].id)
  const [pinInput, setPinInput] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [pinError, setPinError] = useState('')

  const [activeTab, setActiveTab] = useState('dashboard')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const [tenants, setTenants] = useState(() => {
    const saved = localStorage.getItem('me_tenants')
    return saved ? JSON.parse(saved) : []
  })
  const [bills, setBills] = useState(() => {
    const saved = localStorage.getItem('me_bills')
    return saved ? JSON.parse(saved) : []
  })
  const [payments, setPayments] = useState(() => {
    const saved = localStorage.getItem('me_payments')
    return saved ? JSON.parse(saved) : []
  })
  const [auditLogs, setAuditLogs] = useState(() => {
    const saved = localStorage.getItem('me_audit_logs')
    return saved ? JSON.parse(saved) : []
  })

  // Tenant Form State
  const [showTenantModal, setShowTenantModal] = useState(false)
  const [editingTenantId, setEditingTenantId] = useState(null)
  const [tenantForm, setTenantForm] = useState({
    room_no: '', name: '', phone: '', nid: '', move_in_date: new Date().toISOString().slice(0, 10),
    base_rent: '', water_bill:0 , gas_bill:0 , service_charge:0 , last_meter_reading: 0,
  })
  const [tenantViewMode, setTenantViewMode] = useState('grouped') // 'grouped' | 'rooms'

  // Bill Form State
  const [billForm, setBillForm] = useState({
    tenant_id: '', billing_month: currentMonthStr(), curr_meter: '', other_charge: 0,
  })
  const [billMessage, setBillMessage] = useState('')

  // Payment & Receipt State
  const [payBill, setPayBill] = useState(null)
  const [payAmount, setPayAmount] = useState('')
  const [payMethod, setPayMethod] = useState('Cash')
  const [receiptBill, setReceiptBill] = useState(null)
  const [showQuickPayModal, setShowQuickPayModal] = useState(false)
  const [quickSelectedBillId, setQuickSelectedBillId] = useState('')

  // Settings / PIN Change State
  const [settingsForm, setSettingsForm] = useState(settings)
  const [settingsMsg, setSettingsMsg] = useState('')
  const [pinForm, setPinForm] = useState({ currentPin: '', newPin: '', confirmPin: '' })
  const [pinChangeMsg, setPinChangeMsg] = useState({ text: '', type: '' })

  // Report Filter
  const [reportMonth, setReportMonth] = useState(currentMonthStr())

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem('me_profiles', JSON.stringify(profiles))
    localStorage.setItem('me_settings', JSON.stringify(settings))
    localStorage.setItem('me_tenants', JSON.stringify(tenants))
    localStorage.setItem('me_bills', JSON.stringify(bills))
    localStorage.setItem('me_payments', JSON.stringify(payments))
    localStorage.setItem('me_audit_logs', JSON.stringify(auditLogs))
  }, [profiles, settings, tenants, bills, payments, auditLogs])

  // Load from Supabase if configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return
    const loadCloudData = async () => {
      try {
        const [
          { data: tData },
          { data: bData },
          { data: pData },
          { data: aData },
          { data: prData },
          { data: sData },
        ] = await Promise.all([
          supabase.from('tenants').select('*').order('room_no'),
          supabase.from('bills').select('*').order('created_at', { ascending: false }),
          supabase.from('payments').select('*').order('collected_at', { ascending: false }),
          supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100),
          supabase.from('profiles').select('*'),
          supabase.from('app_settings').select('*').eq('id', 1).maybeSingle(),
        ])
        if (prData?.length) {
          setProfiles(prData)
          setSelectedProfileId(prData[0].id)
        }
        if (sData) {
          setSettings(sData)
          setSettingsForm(sData)
        }
        if (tData) setTenants(tData)
        if (bData) setBills(bData)
        if (pData) setPayments(pData)
        if (aData) setAuditLogs(aData)
      } catch (err) {
        console.error('Supabase sync error:', err)
      }
    }
    loadCloudData()
  }, [])

  const addAuditLog = async (action, details) => {
    if (!currentUser) return
    const log = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      actor_name: currentUser.full_name,
      actor_role: currentUser.role,
      action,
      details,
      created_at: new Date().toISOString(),
    }
    setAuditLogs((prev) => [log, ...prev])
    if (isSupabaseConfigured && supabase) {
      await supabase.from('audit_logs').insert(log)
    }
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    const profile = profiles.find((p) => p.id === selectedProfileId)
    if (!profile) return
    if (pinInput === profile.pin_code) {
      setCurrentUser(profile)
      if (rememberMe) {
        localStorage.setItem('me_active_user_id', profile.id)
      } else {
        sessionStorage.setItem('me_active_user_id', profile.id)
        localStorage.removeItem('me_active_user_id')
      }
      setPinInput('')
      setPinError('')
    } else {
      setPinError('ভুল PIN দিয়েছেন! আবার চেষ্টা করুন।')
    }
  }

  const handleLogout = () => {
    if (!window.confirm('আপনি কি নিশ্চিতভাবে লগআউট করতে চান?')) return
    setCurrentUser(null)
    localStorage.removeItem('me_active_user_id')
    sessionStorage.removeItem('me_active_user_id')
    setActiveTab('dashboard')
  }

  // Change PIN for current user
  const handleChangePin = async (e) => {
    e.preventDefault()
    setPinChangeMsg({ text: '', type: '' })
    if (pinForm.currentPin !== currentUser.pin_code) {
      setPinChangeMsg({ text: 'বর্তমান PIN টি সঠিক নয়।', type: 'error' })
      return
    }
    if (!/^\d{4}$/.test(pinForm.newPin)) {
      setPinChangeMsg({ text: 'নতুন PIN অবশ্যই ৪ সংখ্যার হতে হবে।', type: 'error' })
      return
    }
    if (pinForm.newPin !== pinForm.confirmPin) {
      setPinChangeMsg({ text: 'নতুন PIN এবং কনফার্ম PIN মেলেনি।', type: 'error' })
      return
    }
    const updatedProfiles = profiles.map((p) =>
      p.id === currentUser.id ? { ...p, pin_code: pinForm.newPin } : p
    )
    setProfiles(updatedProfiles)
    setCurrentUser({ ...currentUser, pin_code: pinForm.newPin })
    if (isSupabaseConfigured && supabase) {
      await supabase.from('profiles').update({ pin_code: pinForm.newPin }).eq('id', currentUser.id)
    }
    await addAuditLog('PIN পরিবর্তন', `${currentUser.full_name} নিজের PIN পরিবর্তন করেছেন।`)
    setPinForm({ currentPin: '', newPin: '', confirmPin: '' })
    setPinChangeMsg({ text: 'PIN সফলভাবে পরিবর্তন হয়েছে!', type: 'success' })
  }

  // Save Receipt & Business Settings (Owner name, phone, address, unit rate)
  const handleSaveSettings = async (e) => {
    e.preventDefault()
    const payload = {
      ...settingsForm,
      unit_rate: Number(settingsForm.unit_rate || 10),
    }
    setSettings(payload)
    if (isSupabaseConfigured && supabase) {
      await supabase.from('app_settings').upsert({ id: 1, ...payload, updated_at: new Date().toISOString() })
    }
    await addAuditLog('সেটিংস আপডেট', `মালিকের নাম: ${payload.owner_name}, ফোন: ${payload.owner_phone}`)
    setSettingsMsg('রসিদ ও মালিকের তথ্য সফলভাবে সেভ হয়েছে!')
    setTimeout(() => setSettingsMsg(''), 3000)
  }

  // Group tenants by person (phone or name) to support multiple rooms under one tenant
  const groupedTenants = useMemo(() => {
    const map = new Map()
    tenants.forEach((t) => {
      const key = (t.phone && t.phone.trim()) ? t.phone.trim() : t.name.trim().toLowerCase()
      if (!map.has(key)) {
        map.set(key, {
          key,
          name: t.name,
          phone: t.phone,
          nid: t.nid,
          rooms: [],
          totalBaseRent: 0,
        })
      }
      const g = map.get(key)
      g.rooms.push(t)
      g.totalBaseRent += Number(t.base_rent || 0)
    })
    return Array.from(map.values())
  }, [tenants])

  // Open modal pre-filled to add another room for an existing tenant
  const openAddRoomForTenant = (tenantInfo) => {
    setEditingTenantId(null)
    setTenantForm({
      room_no: '',
      name: tenantInfo.name,
      phone: tenantInfo.phone || '',
      nid: tenantInfo.nid || '',
      move_in_date: new Date().toISOString().slice(0, 10),
      base_rent: '',
      water_bill: 300,
      gas_bill: 1080,
      service_charge: 500,
      last_meter_reading: 0,
    })
    setShowTenantModal(true)
  }

  // Save Tenant / Room (Add or Edit)
  const handleSaveTenant = async (e) => {
    e.preventDefault()
    if (!tenantForm.room_no || !tenantForm.name) return
    const payload = {
      ...tenantForm,
      base_rent: Number(tenantForm.base_rent || 0),
      water_bill: Number(tenantForm.water_bill || 0),
      gas_bill: Number(tenantForm.gas_bill || 0),
      service_charge: Number(tenantForm.service_charge || 0),
      last_meter_reading: Number(tenantForm.last_meter_reading || 0),
      status: 'active',
    }
    if (editingTenantId) {
      const updated = { ...payload, id: editingTenantId }
      setTenants((prev) => prev.map((t) => (t.id === editingTenantId ? updated : t)))
      if (isSupabaseConfigured && supabase) {
        await supabase.from('tenants').update(payload).eq('id', editingTenantId)
      }
      await addAuditLog('রুম/ভাড়াটিয়া আপডেট', `রুম ${payload.room_no} (${payload.name}) আপডেট করা হয়েছে।`)
    } else {
      const newTenant = { ...payload, id: crypto.randomUUID ? crypto.randomUUID() : `t-${Date.now()}` }
      setTenants((prev) => [...prev, newTenant])
      if (isSupabaseConfigured && supabase) {
        await supabase.from('tenants').insert(newTenant)
      }
      await addAuditLog('নতুন রুম/ভাড়াটিয়া', `রুম ${payload.room_no} (${payload.name}) যুক্ত করা হয়েছে।`)
    }
    setShowTenantModal(false)
    setEditingTenantId(null)
    setTenantForm({
      room_no: '', name: '', phone: '', nid: '', move_in_date: new Date().toISOString().slice(0, 10),
      base_rent: '', water_bill: 300, gas_bill: 1080, service_charge: 500, last_meter_reading: 0,
    })
  }

  const handleDeleteTenant = async (tenant) => {
    if (currentUser?.role !== 'owner') return
    if (!window.confirm(`রুম ${tenant.room_no} (${tenant.name}) মুছে ফেলতে চান?`)) return
    setTenants((prev) => prev.filter((t) => t.id !== tenant.id))
    if (isSupabaseConfigured && supabase) {
      await supabase.from('tenants').delete().eq('id', tenant.id)
    }
    await addAuditLog('রুম ডিলিট', `রুম ${tenant.room_no} (${tenant.name}) মুছে ফেলা হয়েছে।`)
  }

  // Generate Monthly Bill
  const selectedBillTenant = tenants.find((t) => t.id === billForm.tenant_id)
  const priorDueForSelected = useMemo(() => {
    if (!selectedBillTenant) return 0
    return bills
      .filter((b) => b.tenant_id === selectedBillTenant.id && b.due_amount > 0 && b.billing_month < billForm.billing_month)
      .reduce((acc, b) => acc + Number(b.due_amount || 0), 0)
  }, [bills, selectedBillTenant, billForm.billing_month])

  const handleGenerateBill = async (e) => {
    e.preventDefault()
    setBillMessage('')
    if (!selectedBillTenant) {
      setBillMessage('অনুগ্রহ করে একটি রুম / ভাড়াটিয়া নির্বাচন করুন।')
      return
    }
    const exists = bills.some(
      (b) => b.tenant_id === selectedBillTenant.id && b.billing_month === billForm.billing_month
    )
    if (exists) {
      setBillMessage(`এই মাসের (${billForm.billing_month}) রুম ${selectedBillTenant.room_no}-এর বিল ইতিমধ্যেই তৈরি করা হয়েছে!`)
      return
    }
    const prevMeter = Number(selectedBillTenant.last_meter_reading || 0)
    const currMeter = Number(billForm.curr_meter || prevMeter)
    if (currMeter < prevMeter) {
      setBillMessage('বর্তমান মিটার রিডিং আগের রিডিংয়ের চেয়ে কম হতে পারবে না।')
      return
    }
    const units = currMeter - prevMeter
    const unitRate = Number(settings.unit_rate || 10)
    const electricity_bill = units * unitRate
    const other_charge = Number(billForm.other_charge || 0)
    const total_amount =
      Number(selectedBillTenant.base_rent || 0) +
      Number(selectedBillTenant.water_bill || 0) +
      Number(selectedBillTenant.gas_bill || 0) +
      Number(selectedBillTenant.service_charge || 0) +
      electricity_bill +
      other_charge +
      priorDueForSelected

    const newBill = {
      id: crypto.randomUUID ? crypto.randomUUID() : `b-${Date.now()}`,
      tenant_id: selectedBillTenant.id,
      billing_month: billForm.billing_month,
      prev_meter: prevMeter,
      curr_meter: currMeter,
      unit_rate: unitRate,
      electricity_bill,
      base_rent: Number(selectedBillTenant.base_rent || 0),
      water_bill: Number(selectedBillTenant.water_bill || 0),
      gas_bill: Number(selectedBillTenant.gas_bill || 0),
      service_charge: Number(selectedBillTenant.service_charge || 0),
      other_charge,
      previous_due: priorDueForSelected,
      total_amount,
      paid_amount: 0,
      due_amount: total_amount,
      status: 'unpaid',
      created_by: currentUser?.full_name || 'System',
      created_at: new Date().toISOString(),
    }

    setBills((prev) => [newBill, ...prev])
    setTenants((prev) =>
      prev.map((t) => (t.id === selectedBillTenant.id ? { ...t, last_meter_reading: currMeter } : t))
    )
    if (isSupabaseConfigured && supabase) {
      await supabase.from('bills').insert(newBill)
      await supabase.from('tenants').update({ last_meter_reading: currMeter }).eq('id', selectedBillTenant.id)
    }
    await addAuditLog('বিল তৈরি', `রুম ${selectedBillTenant.room_no} (${billForm.billing_month}) - মোট ${formatMoney(total_amount)}`)
    setBillMessage(`রুম ${selectedBillTenant.room_no}-এর বিল সফলভাবে তৈরি হয়েছে।`)
    setBillForm((prev) => ({ ...prev, curr_meter: '', other_charge: 0 }))
  }

  // Receive Payment
  const handleCollectPayment = async (e) => {
    e.preventDefault()
    if (!payBill) return
    const amount = Number(payAmount || 0)
    if (amount <= 0 || amount > payBill.due_amount) return

    const newPaid = Number(payBill.paid_amount || 0) + amount
    const newDue = Number(payBill.total_amount || 0) - newPaid
    const newStatus = newDue <= 0 ? 'paid' : 'partial'

    const updatedBill = { ...payBill, paid_amount: newPaid, due_amount: newDue, status: newStatus }
    const paymentRecord = {
      id: crypto.randomUUID ? crypto.randomUUID() : `p-${Date.now()}`,
      bill_id: payBill.id,
      tenant_id: payBill.tenant_id,
      amount,
      payment_method: payMethod,
      collected_by: currentUser?.full_name || 'Collector',
      collected_at: new Date().toISOString(),
    }

    setBills((prev) => prev.map((b) => (b.id === payBill.id ? updatedBill : b)))
    setPayments((prev) => [paymentRecord, ...prev])
    if (isSupabaseConfigured && supabase) {
      await supabase.from('bills').update({ paid_amount: newPaid, due_amount: newDue, status: newStatus }).eq('id', payBill.id)
      await supabase.from('payments').insert(paymentRecord)
    }
    const tenant = tenants.find((t) => t.id === payBill.tenant_id)
    await addAuditLog('পেমেন্ট আদায়', `রুম ${tenant?.room_no || ''} (${payBill.billing_month}) - ${formatMoney(amount)} (${payMethod})`)
    setPayBill(null)
    setPayAmount('')
    setReceiptBill(updatedBill)
  }

  // Dashboard Stats
  const stats = useMemo(() => {
    const monthBills = bills.filter((b) => b.billing_month === currentMonthStr())
    const totalRentExpected = monthBills.reduce((s, b) => s + Number(b.total_amount || 0), 0)
    const totalCollected = monthBills.reduce((s, b) => s + Number(b.paid_amount || 0), 0)
    const totalDue = bills.reduce((s, b) => s + Number(b.due_amount || 0), 0)
    return {
      totalRooms: tenants.length,
      totalUniqueTenants: groupedTenants.length,
      totalRentExpected,
      totalCollected,
      totalDue,
    }
  }, [tenants, groupedTenants, bills])

  const getTenant = (id) => tenants.find((t) => t.id === id)
  const dueBills = useMemo(() => bills.filter((b) => Number(b.due_amount || 0) > 0), [bills])

  // PIN Login Screen
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white/95 backdrop-blur rounded-3xl shadow-2xl p-6 sm:p-8 border border-white/20">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-tr from-blue-700 to-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg mb-3">
              <Building2 className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">{settings.business_name}</h1>
            <p className="text-sm text-slate-500 mt-0.5">মালিক: {settings.owner_name}</p>
            <div className={`mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${isSupabaseConfigured ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
              {isSupabaseConfigured ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
              {isSupabaseConfigured ? 'Supabase Cloud Connected' : 'লোকাল মোড (ডেমো)'}
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">প্রোফাইল নির্বাচন করুন</label>
              <select
                value={selectedProfileId}
                onChange={(e) => setSelectedProfileId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name} — ({p.role === 'owner' ? 'মালিক' : 'কালেক্টর'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">৪-ডিজিট PIN</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  maxLength={4}
                  inputMode="numeric"
                  placeholder="••••"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-center tracking-[0.6em] text-xl font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              {pinError && <p className="text-xs text-rose-600 mt-1.5 font-medium">{pinError}</p>}
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-500"
              />
              এই ডিভাইসে লগইন মনে রাখুন
            </label>

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-800 hover:to-indigo-800 text-white font-semibold py-3 rounded-xl shadow-lg shadow-blue-900/20 transition active:scale-[0.99]"
            >
              প্রবেশ করুন
            </button>

            <p className="text-[11px] text-slate-400 text-center pt-1">
              ডিফল্ট PIN: মালিক <span className="font-semibold text-slate-600">1234</span> | কালেক্টর <span className="font-semibold text-slate-600">0000</span>
            </p>
          </form>
        </div>
      </div>
    )
  }

  const navItems = [
    { id: 'dashboard', label: 'ড্যাশবোর্ড', icon: Building2 },
    { id: 'tenants', label: 'ভাড়াটিয়া ও রুম', icon: Users },
    { id: 'billing', label: 'বিল ও পেমেন্ট', icon: Receipt },
    { id: 'reports', label: 'রিপোর্ট', icon: FileBarChart2 },
    { id: 'settings', label: 'সেটিংস ও PIN', icon: Settings },
    ...(currentUser.role === 'owner' ? [{ id: 'audit', label: 'অডিট লগ', icon: ShieldCheck }] : []),
  ]

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-100/70">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 bg-slate-900 text-white flex-col p-4 no-print shrink-0">
        <div className="flex items-center gap-3 px-2 py-3 mb-6 border-b border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-bold text-base leading-tight truncate">{settings.business_name}</h2>
            <p className="text-xs text-slate-400 truncate">
              {currentUser.role === 'owner' ? 'Owner Admin' : 'Collector Panel'}
            </p>
          </div>
        </div>

        <nav className="space-y-1 flex-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active ? 'bg-blue-600 text-white shadow-md shadow-blue-900/40' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="pt-4 border-t border-slate-800">
          <div className="px-2 mb-3">
            <p className="text-[11px] text-slate-400">লগইন আছেন:</p>
            <p className="text-sm font-semibold truncate">{currentUser.full_name}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white py-2.5 rounded-xl text-sm font-medium transition"
          >
            <LogOut className="w-4 h-4" /> লগআউট
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-30 shadow-md no-print">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-sm leading-tight truncate">{settings.business_name}</h1>
            <p className="text-[11px] text-slate-400 truncate">{currentUser.role === 'owner' ? 'মালিক' : 'কালেক্টর'} • {currentUser.full_name.split(' ')[0]}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setActiveTab('settings')} className="p-2 rounded-lg bg-slate-800 text-slate-200" title="সেটিংস">
            <Settings className="w-4 h-4" />
          </button>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 rounded-lg bg-slate-800">
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-slate-800 text-white px-4 py-3 space-y-1 no-print shadow-xl">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                onClick={() => { setActiveTab(item.id); setMobileMenuOpen(false) }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm ${
                  activeTab === item.id ? 'bg-blue-600 text-white' : 'text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" /> {item.label}
              </button>
            )
          })}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-rose-300"
          >
            <LogOut className="w-4 h-4" /> লগআউট
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 pb-28 md:pb-10 max-w-6xl w-full mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6 no-print">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-slate-900">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h2>
            <p className="text-xs md:text-sm text-slate-500">মাস: {currentMonthStr()} • মালিক: {settings.owner_name}</p>
          </div>
          <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${
            isSupabaseConfigured ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
          }`}>
            {isSupabaseConfigured ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
            {isSupabaseConfigured ? 'ক্লাউড সিঙ্ক চালু' : 'ডেমো / লোকাল মোড'}
          </div>
        </div>

        {/* DASHBOARD TAB */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Quick Actions Bar */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  if (!billForm.tenant_id && tenants[0]) {
                    setBillForm((prev) => ({ ...prev, tenant_id: tenants[0].id }))
                  }
                  setBillMessage('')
                  setActiveTab('billing')
                }}
                className="group bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-800 hover:to-indigo-800 text-white rounded-2xl p-3.5 md:p-4 shadow-md shadow-blue-900/15 flex items-center justify-between gap-2 transition active:scale-[0.99] text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <Plus className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm md:text-base leading-tight truncate">বিল তৈরি</p>
                    <p className="text-[11px] text-blue-100 truncate">মিটার ও মাসিক বিল</p>
                  </div>
                </div>
                <span className="hidden sm:inline-block text-xs bg-white/15 px-2.5 py-1 rounded-lg font-medium">শর্টকাট</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const firstDue = dueBills[0]
                  setQuickSelectedBillId(firstDue ? firstDue.id : '')
                  if (firstDue) {
                    setPayBill(firstDue)
                    setPayAmount(String(firstDue.due_amount))
                  }
                  setShowQuickPayModal(true)
                }}
                className="group bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-2xl p-3.5 md:p-4 shadow-md shadow-emerald-900/15 flex items-center justify-between gap-2 transition active:scale-[0.99] text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm md:text-base leading-tight truncate">পেমেন্ট গ্রহণ</p>
                    <p className="text-[11px] text-emerald-100 truncate">বকেয়া: {dueBills.length}টি বিল</p>
                  </div>
                </div>
                <span className="hidden sm:inline-block text-xs bg-white/15 px-2.5 py-1 rounded-lg font-medium">শর্টকাট</span>
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
              <div className="bg-white rounded-2xl p-4 md:p-5 border border-slate-200/80 shadow-sm">
                <p className="text-xs text-slate-500 font-medium">মোট রুম / ভাড়াটিয়া</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{stats.totalRooms} <span className="text-sm font-medium text-slate-400">({stats.totalUniqueTenants} জন)</span></p>
              </div>
              <div className="bg-white rounded-2xl p-4 md:p-5 border border-slate-200/80 shadow-sm">
                <p className="text-xs text-slate-500 font-medium">এই মাসের মোট বিল</p>
                <p className="text-2xl font-bold text-blue-700 mt-1">{formatMoney(stats.totalRentExpected)}</p>
              </div>
              <div className="bg-white rounded-2xl p-4 md:p-5 border border-slate-200/80 shadow-sm">
                <p className="text-xs text-slate-500 font-medium">মোট আদায়</p>
                <p className="text-2xl font-bold text-emerald-600 mt-1">{formatMoney(stats.totalCollected)}</p>
              </div>
              <div className="bg-white rounded-2xl p-4 md:p-5 border border-slate-200/80 shadow-sm">
                <p className="text-xs text-slate-500 font-medium">সর্বমোট বকেয়া</p>
                <p className="text-2xl font-bold text-rose-600 mt-1">{formatMoney(stats.totalDue)}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
              <h3 className="font-bold text-slate-900 mb-3">সাম্প্রতিক পেমেন্ট আদায়</h3>
              {payments.length === 0 ? (
                <p className="text-sm text-slate-500">এখনো কোনো পেমেন্ট এন্ট্রি করা হয়নি।</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {payments.slice(0, 6).map((p) => {
                    const t = getTenant(p.tenant_id)
                    return (
                      <div key={p.id} className="py-3 flex items-center justify-between text-sm">
                        <div>
                          <p className="font-semibold text-slate-800">{t?.name || 'অজানা'} <span className="text-xs font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md ml-1">রুম {t?.room_no || '-'}</span></p>
                          <p className="text-xs text-slate-500 mt-0.5">{p.payment_method} • {p.collected_by}</p>
                        </div>
                        <span className="font-bold text-emerald-600">{formatMoney(p.amount)}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TENANTS & MULTI-ROOM TAB */}
        {activeTab === 'tenants' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
                <button
                  onClick={() => setTenantViewMode('grouped')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                    tenantViewMode === 'grouped' ? 'bg-blue-700 text-white shadow' : 'text-slate-600'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" /> ভাড়াটিয়া অনুযায়ী ({groupedTenants.length})
                </button>
                <button
                  onClick={() => setTenantViewMode('rooms')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                    tenantViewMode === 'rooms' ? 'bg-blue-700 text-white shadow' : 'text-slate-600'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" /> সব রুম ({tenants.length})
                </button>
              </div>
              <button
                onClick={() => { setEditingTenantId(null); setShowTenantModal(true) }}
                className="inline-flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm"
              >
                <Plus className="w-4 h-4" /> নতুন ভাড়াটিয়া / রুম
              </button>
            </div>

            {tenantViewMode === 'grouped' ? (
              <div className="space-y-4">
                {groupedTenants.map((group) => (
                  <div key={group.key} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-lg font-bold text-slate-900">{group.name}</h3>
                          <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                            মোট {group.rooms.length}টি রুম
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          ফোন: {group.phone || '-'} | NID: {group.nid || '-'} | মোট মূল ভাড়া: <b className="text-slate-800">{formatMoney(group.totalBaseRent)}</b>
                        </p>
                      </div>
                      <button
                        onClick={() => openAddRoomForTenant(group)}
                        className="inline-flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 px-3 py-1.5 rounded-xl text-xs font-semibold transition"
                      >
                        <CopyPlus className="w-3.5 h-3.5" /> আরেকটি রুম যোগ করুন
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {group.rooms.map((t) => (
                        <div key={t.id} className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/70">
                          <div className="flex items-start justify-between mb-2">
                            <span className="px-2.5 py-0.5 rounded-lg bg-blue-700 text-white text-xs font-bold">
                              রুম {t.room_no}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => { setEditingTenantId(t.id); setTenantForm(t); setShowTenantModal(true) }}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-blue-700"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {currentUser.role === 'owner' && (
                                <button
                                  onClick={() => handleDeleteTenant(t)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="text-xs space-y-1 text-slate-600">
                            <div className="flex justify-between"><span>মূল ভাড়া:</span><b className="text-slate-900">{formatMoney(t.base_rent)}</b></div>
                            <div className="flex justify-between"><span>পানি/গ্যাস/সার্ভিস:</span><b className="text-slate-800">{formatMoney(Number(t.water_bill) + Number(t.gas_bill) + Number(t.service_charge))}</b></div>
                            <div className="flex justify-between text-blue-700"><span>মিটার রিডিং:</span><b>{t.last_meter_reading} ইউনিট</b></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {tenants.map((t) => (
                  <div key={t.id} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="inline-block px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold mb-1">
                          রুম {t.room_no}
                        </span>
                        <h3 className="text-lg font-bold text-slate-900">{t.name}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">ফোন: {t.phone || '-'} | NID: {t.nid || '-'}</p>
                        <p className="text-xs text-slate-500">মুভ-ইন: {t.move_in_date || '-'}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => { setEditingTenantId(t.id); setTenantForm(t); setShowTenantModal(true) }}
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-700"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {currentUser.role === 'owner' && (
                          <button
                            onClick={() => handleDeleteTenant(t)}
                            className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-100 text-xs">
                      <div>মূল ভাড়া: <span className="font-bold text-slate-800">{formatMoney(t.base_rent)}</span></div>
                      <div>পানি: <span className="font-bold text-slate-800">{formatMoney(t.water_bill)}</span></div>
                      <div>গ্যাস: <span className="font-bold text-slate-800">{formatMoney(t.gas_bill)}</span></div>
                      <div>সার্ভিস: <span className="font-bold text-slate-800">{formatMoney(t.service_charge)}</span></div>
                      <div className="col-span-2 text-blue-700 font-semibold">সর্বশেষ মিটার রিডিং: {t.last_meter_reading} ইউনিট</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* BILLING & PAYMENT TAB */}
        {activeTab === 'billing' && (
          <div className="space-y-6">
            <form onSubmit={handleGenerateBill} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-slate-900">নতুন মাসিক বিল তৈরি করুন</h3>
                <span className="text-xs text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                  বর্তমান বিদ্যুৎ রেট: <b className="text-slate-800">{settings.unit_rate}৳/ইউনিট</b> (সেটিংস থেকে পরিবর্তনযোগ্য)
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <select
                  value={billForm.tenant_id}
                  onChange={(e) => setBillForm({ ...billForm, tenant_id: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
                  required
                >
                  <option value="">রুম ও ভাড়াটিয়া নির্বাচন করুন</option>
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>রুম {t.room_no} — {t.name}</option>
                  ))}
                </select>
                <input
                  type="month"
                  value={billForm.billing_month}
                  onChange={(e) => setBillForm({ ...billForm, billing_month: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  required
                />
                <input
                  type="number"
                  placeholder={selectedBillTenant ? `বর্তমান মিটার (আগের: ${selectedBillTenant.last_meter_reading})` : 'বর্তমান মিটার রিডিং'}
                  value={billForm.curr_meter}
                  onChange={(e) => setBillForm({ ...billForm, curr_meter: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  required
                />
                <input
                  type="number"
                  placeholder="অন্যান্য চার্জ (ঐচ্ছিক)"
                  value={billForm.other_charge}
                  onChange={(e) => setBillForm({ ...billForm, other_charge: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </div>

              {selectedBillTenant && (
                <div className="text-xs bg-blue-50 text-blue-800 rounded-xl p-3 flex flex-wrap gap-4">
                  <span>রুম: <b>{selectedBillTenant.room_no}</b> ({selectedBillTenant.name})</span>
                  <span>আগের মিটার: <b>{selectedBillTenant.last_meter_reading}</b></span>
                  <span>আগের বকেয়া (ক্যারি-ফরোয়ার্ড): <b>{formatMoney(priorDueForSelected)}</b></span>
                </div>
              )}

              {billMessage && (
                <div className="text-xs flex items-center gap-2 text-blue-700 bg-blue-50 px-3 py-2 rounded-xl">
                  <AlertCircle className="w-4 h-4" /> {billMessage}
                </div>
              )}

              <button
                type="submit"
                className="bg-blue-700 hover:bg-blue-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm"
              >
                বিল জেনারেট করুন
              </button>
            </form>

            <div className="space-y-3">
              <h3 className="font-bold text-slate-900">সকল বিলের তালিকা</h3>
              {bills.length === 0 ? (
                <div className="bg-white rounded-2xl p-6 text-center text-sm text-slate-500 border border-slate-200/80">
                  কোনো বিল তৈরি করা হয়নি।
                </div>
              ) : (
                bills.map((b) => {
                  const t = getTenant(b.tenant_id)
                  return (
                    <div key={b.id} className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-900">রুম {t?.room_no || '-'} — {t?.name || 'অজানা'}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            b.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                            b.status === 'partial' ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'
                          }`}>
                            {b.status === 'paid' ? 'পেইড' : b.status === 'partial' ? 'আংশিক' : 'বকেয়া'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          মাস: {b.billing_month} • বিদ্যুৎ: {formatMoney(b.electricity_bill)} • আগের বকেয়া: {formatMoney(b.previous_due)}
                        </p>
                        <p className="text-sm font-semibold mt-1">
                          মোট: <span className="text-slate-900">{formatMoney(b.total_amount)}</span> |
                          আদায়: <span className="text-emerald-600"> {formatMoney(b.paid_amount)}</span> |
                          বাকি: <span className="text-rose-600"> {formatMoney(b.due_amount)}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {b.due_amount > 0 && (
                          <button
                            onClick={() => { setPayBill(b); setPayAmount(String(b.due_amount)) }}
                            className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold"
                          >
                            <Wallet className="w-3.5 h-3.5" /> পেমেন্ট নিন
                          </button>
                        )}
                        <button
                          onClick={() => setReceiptBill(b)}
                          className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 px-3.5 py-2 rounded-xl text-xs font-semibold"
                        >
                          <Printer className="w-3.5 h-3.5" /> রসিদ
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        )}

        {/* REPORTS TAB */}
        {activeTab === 'reports' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900">মাসিক হিসাব রিপোর্ট</h3>
                <p className="text-xs text-slate-500">নির্দিষ্ট মাসের মোট বিল, আদায় ও বকেয়া</p>
              </div>
              <input
                type="month"
                value={reportMonth}
                onChange={(e) => setReportMonth(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {(() => {
              const filtered = bills.filter((b) => b.billing_month === reportMonth)
              const tot = filtered.reduce((s, b) => s + Number(b.total_amount || 0), 0)
              const col = filtered.reduce((s, b) => s + Number(b.paid_amount || 0), 0)
              const due = filtered.reduce((s, b) => s + Number(b.due_amount || 0), 0)
              return (
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="bg-blue-50 rounded-xl p-3">
                      <p className="text-xs text-blue-700">মোট বিল</p>
                      <p className="text-lg font-bold text-blue-900">{formatMoney(tot)}</p>
                    </div>
                    <div className="bg-emerald-50 rounded-xl p-3">
                      <p className="text-xs text-emerald-700">আদায়</p>
                      <p className="text-lg font-bold text-emerald-900">{formatMoney(col)}</p>
                    </div>
                    <div className="bg-rose-50 rounded-xl p-3">
                      <p className="text-xs text-rose-700">বকেয়া</p>
                      <p className="text-lg font-bold text-rose-900">{formatMoney(due)}</p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-2">রুম</th>
                          <th className="py-2">ভাড়াটিয়া</th>
                          <th className="py-2 text-right">মোট</th>
                          <th className="py-2 text-right">আদায়</th>
                          <th className="py-2 text-right">বকেয়া</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filtered.map((b) => {
                          const t = getTenant(b.tenant_id)
                          return (
                            <tr key={b.id}>
                              <td className="py-2.5 font-semibold">{t?.room_no || '-'}</td>
                              <td className="py-2.5">{t?.name || '-'}</td>
                              <td className="py-2.5 text-right">{formatMoney(b.total_amount)}</td>
                              <td className="py-2.5 text-right text-emerald-600">{formatMoney(b.paid_amount)}</td>
                              <td className="py-2.5 text-right text-rose-600">{formatMoney(b.due_amount)}</td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            })()}
          </div>
        )}

        {/* SETTINGS & PIN CHANGE TAB */}
        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* PIN Change Card */}
            <form onSubmit={handleChangePin} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">PIN পরিবর্তন করুন</h3>
                  <p className="text-xs text-slate-500">প্রোফাইল: {currentUser.full_name}</p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">বর্তমান PIN</label>
                  <input
                    type="password"
                    maxLength={4}
                    inputMode="numeric"
                    required
                    value={pinForm.currentPin}
                    onChange={(e) => setPinForm({ ...pinForm, currentPin: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tracking-[0.4em] font-bold"
                    placeholder="••••"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">নতুন ৪-ডিজিট PIN</label>
                    <input
                      type="password"
                      maxLength={4}
                      inputMode="numeric"
                      required
                      value={pinForm.newPin}
                      onChange={(e) => setPinForm({ ...pinForm, newPin: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tracking-[0.4em] font-bold"
                      placeholder="••••"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">কনফার্ম PIN</label>
                    <input
                      type="password"
                      maxLength={4}
                      inputMode="numeric"
                      required
                      value={pinForm.confirmPin}
                      onChange={(e) => setPinForm({ ...pinForm, confirmPin: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tracking-[0.4em] font-bold"
                      placeholder="••••"
                    />
                  </div>
                </div>
              </div>

              {pinChangeMsg.text && (
                <p className={`text-xs font-medium px-3 py-2 rounded-xl ${
                  pinChangeMsg.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
                }`}>
                  {pinChangeMsg.text}
                </p>
              )}

              <button
                type="submit"
                className="w-full bg-blue-700 hover:bg-blue-800 text-white py-2.5 rounded-xl text-sm font-semibold shadow-sm"
              >
                PIN আপডেট করুন
              </button>
            </form>

            {/* Receipt & Owner Info Settings */}
            <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">রসিদ ও মালিকের তথ্য</h3>
                  <p className="text-xs text-slate-500">এগুলো প্রতিটি রসিদের ওপর দেখাবে</p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">প্রতিষ্ঠান / বাড়ির নাম</label>
                  <input
                    required
                    value={settingsForm.business_name}
                    onChange={(e) => setSettingsForm({ ...settingsForm, business_name: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">মালিকের নাম</label>
                    <input
                      required
                      value={settingsForm.owner_name}
                      onChange={(e) => setSettingsForm({ ...settingsForm, owner_name: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">ফোন নাম্বার (রসিদে দেখাবে)</label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                      <input
                        value={settingsForm.owner_phone}
                        onChange={(e) => setSettingsForm({ ...settingsForm, owner_phone: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 pl-8 pr-3 py-2.5 text-sm"
                        placeholder="017XX-XXXXXX"
                      />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">ঠিকানা (ঐচ্ছিক)</label>
                    <input
                      value={settingsForm.address}
                      onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">বিদ্যুৎ ইউনিট রেট (৳)</label>
                    <input
                      type="number"
                      min={1}
                      value={settingsForm.unit_rate}
                      onChange={(e) => setSettingsForm({ ...settingsForm, unit_rate: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold"
                    />
                  </div>
                </div>
              </div>

              {settingsMsg && (
                <p className="text-xs font-medium px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700">
                  {settingsMsg}
                </p>
              )}

              <button
                type="submit"
                className="w-full bg-indigo-700 hover:bg-indigo-800 text-white py-2.5 rounded-xl text-sm font-semibold shadow-sm"
              >
                তথ্য সেভ করুন
              </button>
            </form>
          </div>
        )}

        {/* AUDIT LOGS TAB (Owner only) */}
        {activeTab === 'audit' && currentUser.role === 'owner' && (
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-3">সিস্টেম অডিট লগ</h3>
            {auditLogs.length === 0 ? (
              <p className="text-sm text-slate-500">কোনো অ্যাক্টিভিটি রেকর্ড নেই।</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <div key={log.id} className="py-3 flex items-start justify-between gap-2 text-sm">
                    <div>
                      <p className="font-semibold text-slate-800">{log.action}</p>
                      <p className="text-xs text-slate-500">{log.details}</p>
                    </div>
                    <div className="text-right text-xs text-slate-400 shrink-0">
                      <p className="font-medium text-slate-600">{log.actor_name}</p>
                      <p>{new Date(log.created_at).toLocaleString('bn-BD')}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t border-slate-200 flex justify-around py-2 px-1 z-30 shadow-lg no-print">
        {[
          { id: 'dashboard', label: 'হোম', icon: Building2 },
          { id: 'tenants', label: 'রুম', icon: Users },
          { id: 'billing', label: 'বিল', icon: Receipt },
          { id: 'reports', label: 'রিপোর্ট', icon: FileBarChart2 },
          { id: 'settings', label: 'সেটিংস', icon: Settings },
        ].map((item) => {
          const Icon = item.icon
          const active = activeTab === item.id
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium transition ${
                active ? 'text-blue-700 bg-blue-50' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      {/* Tenant / Room Modal */}
      {showTenantModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto shadow-2xl">
            <h3 className="text-lg font-bold mb-1">{editingTenantId ? 'রুম ও ভাড়াটিয়া এডিট করুন' : 'নতুন রুম / ভাড়াটিয়া যুক্ত করুন'}</h3>
            <p className="text-xs text-slate-500 mb-4">একই ভাড়াটিয়ার অধীনে একাধিক রুম রাখতে একই নাম ও ফোন নম্বর ব্যবহার করুন।</p>
            <form onSubmit={handleSaveTenant} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="রুম নং (যেমন A-2)" value={tenantForm.room_no} onChange={(e) => setTenantForm({ ...tenantForm, room_no: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <input required placeholder="ভাড়াটিয়ার নাম" value={tenantForm.name} onChange={(e) => setTenantForm({ ...tenantForm, name: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <input placeholder="মোবাইল নম্বর" value={tenantForm.phone} onChange={(e) => setTenantForm({ ...tenantForm, phone: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <input placeholder="NID নম্বর" value={tenantForm.nid} onChange={(e) => setTenantForm({ ...tenantForm, nid: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <input type="date" value={tenantForm.move_in_date} onChange={(e) => setTenantForm({ ...tenantForm, move_in_date: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <input type="number" required placeholder="মূল ভাড়া" value={tenantForm.base_rent} onChange={(e) => setTenantForm({ ...tenantForm, base_rent: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <input type="number" placeholder="পানি বিল" value={tenantForm.water_bill || ''} onChange={(e) => setTenantForm({ ...tenantForm, water_bill: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <input type="number" placeholder="গ্যাস বিল" value={tenantForm.gas_bill || ''} onChange={(e) => setTenantForm({ ...tenantForm, gas_bill: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <input type="number" placeholder="সার্ভিস চার্জ" value={tenantForm.service_charge || ''} onChange={(e) => setTenantForm({ ...tenantForm, service_charge: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <input type="number" placeholder="শুরুর মিটার রিডিং" value={tenantForm.last_meter_reading || ''} onChange={(e) => setTenantForm({ ...tenantForm, last_meter_reading: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setShowTenantModal(false)} className="px-4 py-2 rounded-xl text-sm bg-slate-100 text-slate-700">বাতিল</button>
                <button type="submit" className="px-4 py-2 rounded-xl text-sm bg-blue-700 text-white font-semibold">সেভ করুন</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Payment Selector Modal */}
      {showQuickPayModal && !payBill && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">শর্টকাট পেমেন্ট গ্রহণ</h3>
                <p className="text-xs text-slate-500">যে রুম বা বিলের টাকা আদায় করবেন তা বেছে নিন</p>
              </div>
              <button onClick={() => setShowQuickPayModal(false)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            {dueBills.length === 0 ? (
              <div className="bg-emerald-50 text-emerald-700 rounded-xl p-4 text-sm text-center font-medium">
                বর্তমানে কোনো বকেয়া বিল নেই!
              </div>
            ) : (
              <div className="space-y-3">
                <select
                  value={quickSelectedBillId}
                  onChange={(e) => setQuickSelectedBillId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
                >
                  {dueBills.map((b) => {
                    const t = getTenant(b.tenant_id)
                    return (
                      <option key={b.id} value={b.id}>
                        রুম {t?.room_no || '-'} — {t?.name || 'অজানা'} ({b.billing_month}) | বাকি {formatMoney(b.due_amount)}
                      </option>
                    )
                  })}
                </select>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowQuickPayModal(false)}
                    className="px-4 py-2 rounded-xl text-sm bg-slate-100 text-slate-700"
                  >
                    বাতিল
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = dueBills.find((b) => b.id === quickSelectedBillId) || dueBills[0]
                      if (target) {
                        setShowQuickPayModal(false)
                        setPayBill(target)
                        setPayAmount(String(target.due_amount))
                      }
                    }}
                    className="px-4 py-2 rounded-xl text-sm bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                  >
                    এগিয়ে যান
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {payBill && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl">
            <h3 className="text-lg font-bold mb-1">পেমেন্ট গ্রহণ</h3>
            <p className="text-xs text-slate-500 mb-4">বকেয়া আছে: {formatMoney(payBill.due_amount)}</p>
            <form onSubmit={handleCollectPayment} className="space-y-3">
              <input
                type="number"
                max={payBill.due_amount}
                min={1}
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-bold"
                placeholder="টাকার পরিমাণ"
              />
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
              >
                <option value="Cash">ক্যাশ</option>
                <option value="bKash">বিকাশ</option>
                <option value="Nagad">নগদ</option>
                <option value="Bank">ব্যাংক</option>
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => { setPayBill(null); setShowQuickPayModal(false) }} className="px-4 py-2 rounded-xl text-sm bg-slate-100">বাতিল</button>
                <button type="submit" className="px-4 py-2 rounded-xl text-sm bg-emerald-600 text-white font-semibold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> কনফার্ম
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Single-Page Receipt Modal (with Owner Name & Phone) */}
      {receiptBill && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div id="printable-receipt" className="border border-slate-300 rounded-xl p-5 space-y-3">
              <div className="text-center border-b border-slate-200 pb-3">
                <h2 className="text-xl font-bold text-slate-900 uppercase">{settings.business_name}</h2>
                <p className="text-xs font-semibold text-slate-700 mt-0.5">মালিক: {settings.owner_name}</p>
                {settings.owner_phone && (
                  <p className="text-xs text-slate-600">মোবাইল: {settings.owner_phone}</p>
                )}
                {settings.address && (
                  <p className="text-[11px] text-slate-500">{settings.address}</p>
                )}
                <p className="text-[11px] text-blue-700 font-semibold mt-1">মাসিক বাড়ি ভাড়া ও বিল রসিদ</p>
              </div>
              {(() => {
                const t = getTenant(receiptBill.tenant_id)
                return (
                  <div className="text-xs space-y-1">
                    <div className="flex justify-between"><span>ভাড়াটিয়া: <b>{t?.name || '-'}</b></span><span>রুম: <b>{t?.room_no || '-'}</b></span></div>
                    <div className="flex justify-between"><span>ফোন: <b>{t?.phone || '-'}</b></span><span>মাস: <b>{receiptBill.billing_month}</b></span></div>
                    <div className="flex justify-between"><span>মিটার: {receiptBill.prev_meter} → {receiptBill.curr_meter}</span><span>স্ট্যাটাস: <b>{receiptBill.status.toUpperCase()}</b></span></div>
                  </div>
                )
              })()}
              <table className="w-full text-xs border-t border-b border-slate-200 my-2">
                <tbody className="divide-y divide-slate-100">
                  <tr><td className="py-1.5">মূল ভাড়া</td><td className="py-1.5 text-right">{formatMoney(receiptBill.base_rent)}</td></tr>
                  <tr><td className="py-1.5">বিদ্যুৎ বিল ({receiptBill.unit_rate}৳/ইউনিট)</td><td className="py-1.5 text-right">{formatMoney(receiptBill.electricity_bill)}</td></tr>
                  <tr><td className="py-1.5">পানি বিল</td><td className="py-1.5 text-right">{formatMoney(receiptBill.water_bill)}</td></tr>
                  <tr><td className="py-1.5">গ্যাস বিল</td><td className="py-1.5 text-right">{formatMoney(receiptBill.gas_bill)}</td></tr>
                  <tr><td className="py-1.5">সার্ভিস চার্জ</td><td className="py-1.5 text-right">{formatMoney(receiptBill.service_charge)}</td></tr>
                  {receiptBill.other_charge > 0 && <tr><td className="py-1.5">অন্যান্য</td><td className="py-1.5 text-right">{formatMoney(receiptBill.other_charge)}</td></tr>}
                  {receiptBill.previous_due > 0 && <tr><td className="py-1.5 text-rose-600">আগের বকেয়া</td><td className="py-1.5 text-right text-rose-600">{formatMoney(receiptBill.previous_due)}</td></tr>}
                </tbody>
              </table>
              <div className="text-sm space-y-1">
                <div className="flex justify-between font-bold"><span>মোট বিল</span><span>{formatMoney(receiptBill.total_amount)}</span></div>
                <div className="flex justify-between text-emerald-700 font-semibold"><span>পরিশোধিত</span><span>{formatMoney(receiptBill.paid_amount)}</span></div>
                <div className="flex justify-between text-rose-700 font-bold"><span>বকেয়া</span><span>{formatMoney(receiptBill.due_amount)}</span></div>
              </div>
              <div className="pt-8 flex justify-between text-xs text-slate-600">
                <div className="border-t border-slate-400 pt-1 w-28 text-center">ভাড়াটিয়ার স্বাক্ষর</div>
                <div className="border-t border-slate-400 pt-1 w-32 text-center">কালেক্টরের স্বাক্ষর</div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4 no-print">
              <button onClick={() => setReceiptBill(null)} className="px-4 py-2 rounded-xl text-sm bg-slate-100">বন্ধ করুন</button>
              <button onClick={() => window.print()} className="px-4 py-2 rounded-xl text-sm bg-blue-700 text-white font-semibold inline-flex items-center gap-1.5">
                <Printer className="w-4 h-4" /> প্রিন্ট / PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
