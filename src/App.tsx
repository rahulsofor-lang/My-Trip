import React, { useState, useEffect } from 'react';
import { 
  Car, 
  Fuel, 
  Wrench, 
  History, 
  Settings, 
  Plus, 
  Calculator, 
  ChevronRight, 
  AlertCircle,
  TrendingUp,
  ArrowRightLeft,
  Calendar,
  MapPin,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---
interface Vehicle {
  id: number;
  name: string;
  year: number;
  plate: string;
  tank_capacity: number;
  odometer: number;
  consumption_gas: number;
  consumption_ethanol: number;
  weight_condition: string;
  observations: string;
}

interface Fueling {
  id: number;
  vehicle_id: number;
  date: string;
  km_registered: number;
  fuel_type: 'gasoline' | 'ethanol';
  liters: number;
  price_per_liter: number;
  total_value: number;
  station: string;
  km_driven: number;
  consumption_real: number;
}

interface Maintenance {
  id: number;
  vehicle_id: number;
  type: string;
  date_execution: string;
  km_execution: number;
  next_km: number;
  next_date: string;
  details: string;
  cost: number;
}

// --- Components ---

const BottomNav = ({ activeTab, setActiveTab, showVehicleForm, setShowVehicleForm }: { activeTab: string, setActiveTab: (t: string) => void, showVehicleForm: boolean, setShowVehicleForm: (b: boolean) => void }) => (
  <nav className="fixed bottom-0 left-0 right-0 bg-bg-card border-t border-border-subtle px-6 py-3 flex justify-between items-center z-50">
    <button onClick={() => { setActiveTab('dashboard'); setShowVehicleForm(false); }} className={`flex flex-col items-center gap-1 ${activeTab === 'dashboard' && !showVehicleForm ? 'text-brand-500' : 'text-text-muted'}`}>
      <TrendingUp size={20} />
      <span className="text-[10px] font-medium">Início</span>
    </button>
    <button onClick={() => setShowVehicleForm(true)} className={`flex flex-col items-center gap-1 ${showVehicleForm ? 'text-brand-500' : 'text-text-muted'}`}>
      <Car size={20} />
      <span className="text-[10px] font-medium">Veículos</span>
    </button>
    <button onClick={() => { setActiveTab('fueling'); setShowVehicleForm(false); }} className={`flex flex-col items-center gap-1 ${activeTab === 'fueling' && !showVehicleForm ? 'text-brand-500' : 'text-text-muted'}`}>
      <Fuel size={20} />
      <span className="text-[10px] font-medium">Abastecer</span>
    </button>
    <button onClick={() => { setActiveTab('maintenance'); setShowVehicleForm(false); }} className={`flex flex-col items-center gap-1 ${activeTab === 'maintenance' && !showVehicleForm ? 'text-brand-500' : 'text-text-muted'}`}>
      <Wrench size={20} />
      <span className="text-[10px] font-medium">Oficina</span>
    </button>
    <button onClick={() => { setActiveTab('history'); setShowVehicleForm(false); }} className={`flex flex-col items-center gap-1 ${activeTab === 'history' && !showVehicleForm ? 'text-brand-500' : 'text-text-muted'}`}>
      <History size={20} />
      <span className="text-[10px] font-medium">Histórico</span>
    </button>
  </nav>
);

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);
  const [showVehicleForm, setShowVehicleForm] = useState(false);
  const [fuelings, setFuelings] = useState<Fueling[]>([]);
  const [maintenances, setMaintenances] = useState<Maintenance[]>([]);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);
  
  // Fueling Form State
  const [fKm, setFKm] = useState('');
  const [fType, setFType] = useState<'gasoline' | 'ethanol'>('gasoline');
  const [fLiters, setFLiters] = useState('');
  const [fPrice, setFPrice] = useState('');
  const [fStation, setFStation] = useState('');

  // Maintenance Form State
  const [showMaintForm, setShowMaintForm] = useState(false);
  const [mType, setMType] = useState('');
  const [mDate, setMDate] = useState(new Date().toISOString().split('T')[0]);
  const [mKm, setMKm] = useState('');
  const [mNextKm, setMNextKm] = useState('');
  const [mNextDate, setMNextDate] = useState('');
  const [mDetails, setMDetails] = useState('');
  const [mCost, setMCost] = useState('');
  const [historyFilter, setHistoryFilter] = useState('Todos');

  // Vehicle Form State
  const [vName, setVName] = useState('');
  const [vYear, setVYear] = useState('');
  const [vPlate, setVPlate] = useState('');
  const [vTank, setVTank] = useState('50');
  const [vOdo, setVOdo] = useState('0');
  const [vConsGas, setVConsGas] = useState('12');
  const [vConsEth, setVConsEth] = useState('8.5');

  // Simulation State
  const [simDist, setSimDist] = useState('100');
  const [simPriceGas, setSimPriceGas] = useState('5.89');
  const [simPriceEth, setSimPriceEth] = useState('3.99');
  const [simAmount, setSimAmount] = useState('100');
  const [simWeight, setSimWeight] = useState('medium');
  const [simResult, setSimResult] = useState<any>(null);

  // Manual Consumption (if no vehicle)
  const [manualConsGas, setManualConsGas] = useState('12');
  const [manualConsEth, setManualConsEth] = useState('8.5');

  useEffect(() => {
    fetchVehicles();

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBtn(true);
    });
  }, []);

  useEffect(() => {
    if (selectedVehicle) {
      fetchFuelings(selectedVehicle.id);
      fetchMaintenances(selectedVehicle.id);
    }
  }, [selectedVehicle]);

  const fetchFuelings = async (id: number) => {
    const res = await fetch(`/api/vehicles/${id}/fuelings`);
    const data = await res.json();
    setFuelings(data);
  };

  const fetchMaintenances = async (id: number) => {
    const res = await fetch(`/api/vehicles/${id}/maintenance`);
    const data = await res.json();
    setMaintenances(data);
  };

  const fetchVehicles = async () => {
    try {
      const res = await fetch('/api/vehicles');
      const data = await res.json();
      setVehicles(data);
      if (data.length > 0 && !selectedVehicle) {
        setSelectedVehicle(data[0]);
      }
      setLoading(false);
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  };

  const calculateSimulation = () => {
    const dist = parseFloat(simDist);
    const pGas = parseFloat(simPriceGas);
    const pEth = parseFloat(simPriceEth);
    const amount = parseFloat(simAmount) || 0;
    
    // Weight Multipliers
    const weightMultipliers: Record<string, number> = {
      light: 1.05,
      medium: 1.0,
      heavy: 0.95
    };
    const mult = weightMultipliers[simWeight] || 1.0;

    const consGas = (selectedVehicle ? selectedVehicle.consumption_gas : parseFloat(manualConsGas)) * mult;
    const consEth = (selectedVehicle ? selectedVehicle.consumption_ethanol : parseFloat(manualConsEth)) * mult;

    const costPerKmGas = pGas / consGas;
    const costPerKmEth = pEth / consEth;

    const totalCostGas = (dist / consGas) * pGas;
    const totalCostEth = (dist / consEth) * pEth;

    const litersGas = amount / pGas;
    const litersEth = amount / pEth;
    const autonomyGas = litersGas * consGas;
    const autonomyEth = litersEth * consEth;

    const diff = Math.abs(totalCostGas - totalCostEth);
    const diffPerc = (diff / Math.max(totalCostGas, totalCostEth)) * 100;

    setSimResult({
      consGas,
      consEth,
      costPerKmGas,
      costPerKmEth,
      totalCostGas,
      totalCostEth,
      litersGas,
      litersEth,
      autonomyGas,
      autonomyEth,
      amount,
      best: costPerKmGas < costPerKmEth ? 'gasoline' : 'ethanol',
      diff,
      diffPerc
    });
  };

  const handleSaveFueling = async () => {
    if (!selectedVehicle) return;
    const total = parseFloat(fLiters) * parseFloat(fPrice);
    const res = await fetch('/api/fuelings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        vehicle_id: selectedVehicle.id,
        date: new Date().toISOString(),
        km_registered: parseFloat(fKm),
        fuel_type: fType,
        liters: parseFloat(fLiters),
        price_per_liter: parseFloat(fPrice),
        total_value: total,
        station: fStation
      })
    });
    if (res.ok) {
      fetchFuelings(selectedVehicle.id);
      fetchVehicles(); // Refresh odometer
      setActiveTab('history');
      setFKm('');
      setFLiters('');
      setFPrice('');
      setFStation('');
    }
  };

  const handleSaveMaintenance = async () => {
    if (!selectedVehicle) return;
    const res = await fetch('/api/maintenance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        vehicle_id: selectedVehicle.id,
        type: mType,
        date_execution: mDate,
        km_execution: parseFloat(mKm),
        next_km: parseFloat(mNextKm) || null,
        next_date: mNextDate || null,
        details: mDetails,
        cost: parseFloat(mCost)
      })
    });
    if (res.ok) {
      fetchMaintenances(selectedVehicle.id);
      setShowMaintForm(false);
      setMType('');
      setMKm('');
      setMNextKm('');
      setMNextDate('');
      setMDetails('');
      setMCost('');
    }
  };

  const handleResetHistory = async () => {
    if (!selectedVehicle) return;
    if (confirm('Deseja realmente apagar todo o histórico deste veículo?')) {
      const res = await fetch(`/api/vehicles/${selectedVehicle.id}/history`, { method: 'DELETE' });
      if (res.ok) {
        setFuelings([]);
        setMaintenances([]);
      }
    }
  };
  const saveVehicle = async () => {
    if (!vName) return alert('Nome do veículo é obrigatório');
    try {
      const res = await fetch('/api/vehicles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: vName,
          year: parseInt(vYear) || null,
          plate: vPlate,
          tank_capacity: parseFloat(vTank),
          odometer: parseFloat(vOdo),
          consumption_gas: parseFloat(vConsGas),
          consumption_ethanol: parseFloat(vConsEth),
          weight_condition: 'medium',
          observations: ''
        })
      });
      if (res.ok) {
        setShowVehicleForm(false);
        fetchVehicles();
        // Reset form
        setVName(''); setVYear(''); setVPlate(''); setVTank('50'); setVOdo('0'); setVConsGas('12'); setVConsEth('8.5');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const renderVehicleForm = () => (
    <div className="space-y-6 pb-24">
      <header className="flex items-center gap-4">
        <button onClick={() => setShowVehicleForm(false)} className="p-2 bg-bg-card rounded-full border border-border-subtle">
          <ChevronRight className="rotate-180 text-text-main" size={20} />
        </button>
        <h1 className="text-2xl font-bold text-text-main">Novo Veículo</h1>
      </header>

      <div className="bg-bg-card p-6 rounded-2xl border border-border-subtle shadow-sm space-y-4">
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-text-muted uppercase">Nome do Veículo (ex: Civic, Onix)</label>
          <input 
            type="text" 
            value={vName}
            onChange={(e) => setVName(e.target.value)}
            className="w-full bg-bg-main border-none rounded-xl p-3 text-lg font-bold text-text-main focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-text-muted uppercase">Ano</label>
            <input 
              type="number" 
              value={vYear}
              onChange={(e) => setVYear(e.target.value)}
              className="w-full bg-bg-main border-none rounded-xl p-3 text-lg font-bold text-text-main focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-text-muted uppercase">Placa</label>
            <input 
              type="text" 
              value={vPlate}
              onChange={(e) => setVPlate(e.target.value)}
              className="w-full bg-bg-main border-none rounded-xl p-3 text-lg font-bold text-text-main focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-text-muted uppercase">Tanque (L)</label>
            <input 
              type="number" 
              value={vTank}
              onChange={(e) => setVTank(e.target.value)}
              className="w-full bg-bg-main border-none rounded-xl p-3 text-lg font-bold text-text-main focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-text-muted uppercase">Odômetro (km)</label>
            <input 
              type="number" 
              value={vOdo}
              onChange={(e) => setVOdo(e.target.value)}
              className="w-full bg-bg-main border-none rounded-xl p-3 text-lg font-bold text-text-main focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-text-muted uppercase">Consumo Gas. (km/L)</label>
            <input 
              type="number" 
              step="0.1"
              value={vConsGas}
              onChange={(e) => setVConsGas(e.target.value)}
              className="w-full bg-bg-main border-none rounded-xl p-3 text-lg font-bold text-text-main focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-text-muted uppercase">Consumo Eta. (km/L)</label>
            <input 
              type="number" 
              step="0.1"
              value={vConsEth}
              onChange={(e) => setVConsEth(e.target.value)}
              className="w-full bg-bg-main border-none rounded-xl p-3 text-lg font-bold text-text-main focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        <button 
          onClick={saveVehicle}
          className="w-full bg-brand-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-brand-900/20 active:scale-95 transition-transform"
        >
          Salvar Veículo
        </button>
      </div>
    </div>
  );

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowInstallBtn(false);
    }
    setDeferredPrompt(null);
  };

  const renderDashboard = () => (
    <div className="flex flex-col min-h-[calc(100vh-120px)] justify-between pb-4">
      <div className="flex-1 flex flex-col items-center justify-center space-y-6">
        <motion.div
          initial={{ scale: 0.5, opacity: 0, rotate: -10 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ 
            type: "spring",
            stiffness: 260,
            damping: 20,
            delay: 0.1
          }}
          className="relative"
        >
          <div className="absolute inset-0 bg-brand-500/20 blur-[80px] rounded-full scale-110" />
          <img 
            src="https://i.postimg.cc/06crxcSf/My-Trip.png" 
            alt="My Trip Logo" 
            className="w-44 relative z-10 drop-shadow-[0_20px_40px_rgba(0,0,0,0.4)] brightness-125"
            referrerPolicy="no-referrer"
          />
        </motion.div>
        
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-center space-y-1.5 px-6"
        >
          <h2 className="text-2xl font-black tracking-tighter text-text-main uppercase italic leading-none">
            My <span className="text-brand-500">Trip</span>
          </h2>
          <p className="text-xs text-text-muted max-w-[240px] mx-auto leading-relaxed font-medium opacity-80">
            Sua jornada inteligente começa aqui. <br/> Economize em cada abastecimento.
          </p>
        </motion.div>

        {selectedVehicle && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.6 }}
            onClick={() => setActiveTab('fueling')}
            className="bg-bg-card/30 backdrop-blur-xl p-3.5 rounded-2xl border border-white/5 flex items-center gap-3 w-full max-w-[260px] cursor-pointer hover:bg-bg-card/50 transition-all active:scale-95 shadow-lg"
          >
            <div className="p-2 bg-brand-500/20 text-brand-500 rounded-xl shadow-inner">
              <Fuel size={20} />
            </div>
            <div className="flex-1">
              <p className="text-[8px] font-black text-brand-500/60 uppercase tracking-[0.2em]">Veículo Ativo</p>
              <p className="text-sm font-bold text-text-main tracking-tight">{selectedVehicle.name}</p>
            </div>
            <ChevronRight size={18} className="text-text-muted opacity-40" />
          </motion.div>
        )}
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8, type: "spring", stiffness: 100 }}
        className="px-6"
      >
        {showInstallBtn && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="px-6 mb-4"
          >
            <button 
              onClick={handleInstallClick}
              className="w-full bg-bg-card text-brand-500 py-3 rounded-xl font-bold border border-brand-500/30 flex items-center justify-center gap-2 text-sm"
            >
              <Plus size={18} />
              Instalar App no Celular
            </button>
          </motion.div>
        )}

        <button 
          onClick={() => setActiveTab('simulator')}
          className="w-full bg-brand-600 text-white py-4 rounded-2xl font-black text-lg shadow-[0_15px_30px_-8px_rgba(20,184,166,0.4)] active:scale-95 transition-all flex items-center justify-center gap-3 uppercase tracking-tighter italic hover:brightness-110"
        >
          <Calculator size={24} className="fill-current" />
          Simule Agora
        </button>
      </motion.div>
    </div>
  );

  const renderSimulator = () => (
    <div className="space-y-6 pb-24">
      <header>
        <h1 className="text-2xl font-bold text-text-main">Simulador</h1>
        <p className="text-sm text-text-muted">Compare gasolina vs etanol</p>
      </header>

      <div className="bg-bg-card p-6 rounded-2xl border border-border-subtle shadow-sm space-y-4">
        {!selectedVehicle && (
          <div className="grid grid-cols-2 gap-4 p-4 bg-brand-500/10 rounded-xl border border-brand-500/20">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-brand-500 uppercase">Consumo Gas. (km/L)</label>
              <input 
                type="number" 
                step="0.1"
                value={manualConsGas}
                onChange={(e) => setManualConsGas(e.target.value)}
                className="w-full bg-bg-main border-none rounded-lg p-2 text-sm font-bold text-text-main focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-brand-500 uppercase">Consumo Eta. (km/L)</label>
              <input 
                type="number" 
                step="0.1"
                value={manualConsEth}
                onChange={(e) => setManualConsEth(e.target.value)}
                className="w-full bg-bg-main border-none rounded-lg p-2 text-sm font-bold text-text-main focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>
        )}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-text-muted uppercase">Distância da Viagem (km)</label>
          <input 
            type="number" 
            value={simDist}
            onChange={(e) => setSimDist(e.target.value)}
            className="w-full bg-bg-main border-none rounded-xl p-3 text-lg font-bold text-text-main focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-text-muted uppercase">Preço Gasolina (R$)</label>
            <input 
              type="number" 
              step="0.01"
              value={simPriceGas}
              onChange={(e) => setSimPriceGas(e.target.value)}
              className="w-full bg-bg-main border-none rounded-xl p-3 text-lg font-bold text-text-main focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-text-muted uppercase">Preço Etanol (R$)</label>
            <input 
              type="number" 
              step="0.01"
              value={simPriceEth}
              onChange={(e) => setSimPriceEth(e.target.value)}
              className="w-full bg-bg-main border-none rounded-xl p-3 text-lg font-bold text-text-main focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-bold text-text-muted uppercase">Condição de Peso</label>
          <div className="flex gap-2">
            {['light', 'medium', 'heavy'].map((w) => (
              <button
                key={w}
                onClick={() => setSimWeight(w)}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${simWeight === w ? 'bg-brand-600 text-white' : 'bg-bg-main text-text-muted border border-border-subtle'}`}
              >
                {w === 'light' ? 'Leve' : w === 'medium' ? 'Médio' : 'Pesado'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-bold text-text-muted uppercase">Valor a Abastecer (R$)</label>
          <input 
            type="number" 
            step="1"
            value={simAmount}
            onChange={(e) => setSimAmount(e.target.value)}
            className="w-full bg-bg-main border-none rounded-xl p-3 text-lg font-bold text-text-main focus:ring-2 focus:ring-brand-500"
            placeholder="Ex: 100"
          />
        </div>

        <button 
          onClick={calculateSimulation}
          className="w-full bg-brand-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-brand-900/20 active:scale-95 transition-transform"
        >
          Calcular Vantagem
        </button>
      </div>

      {simResult && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className={`p-6 rounded-2xl border-2 ${simResult.best === 'ethanol' ? 'bg-brand-500/10 border-brand-500/30' : 'bg-accent-500/10 border-accent-500/30'}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className={`p-2 rounded-lg ${simResult.best === 'ethanol' ? 'bg-brand-600' : 'bg-accent-600'} text-white`}>
                <TrendingUp size={20} />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase opacity-60 text-text-main">Recomendação</p>
                <h3 className="text-lg font-bold text-text-main">Abasteça com {simResult.best === 'ethanol' ? 'Etanol' : 'Gasolina'}</h3>
              </div>
            </div>
            <p className="text-sm font-medium text-text-main opacity-90">
              Economia de <span className="font-bold">R$ {simResult.diff.toFixed(2)}</span> ({simResult.diffPerc.toFixed(1)}%) nesta viagem.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-bg-card p-4 rounded-2xl border border-border-subtle shadow-sm">
              <p className="text-[10px] font-bold text-text-muted uppercase mb-2">Custo Total Gasolina</p>
              <p className="text-xl font-bold text-text-main">R$ {simResult.totalCostGas.toFixed(2)}</p>
              <p className="text-[10px] text-text-muted mt-1">R$ {simResult.costPerKmGas.toFixed(3)}/km</p>
            </div>
            <div className="bg-bg-card p-4 rounded-2xl border border-border-subtle shadow-sm">
              <p className="text-[10px] font-bold text-text-muted uppercase mb-2">Custo Total Etanol</p>
              <p className="text-xl font-bold text-text-main">R$ {simResult.totalCostEth.toFixed(2)}</p>
              <p className="text-[10px] text-text-muted mt-1">R$ {simResult.costPerKmEth.toFixed(3)}/km</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-bg-card p-4 rounded-2xl border border-border-subtle shadow-sm">
              <p className="text-[10px] font-bold text-text-muted uppercase mb-2">Autonomia Gasolina (R$ {simResult.amount})</p>
              <p className="text-xl font-bold text-text-main">{simResult.autonomyGas.toFixed(1)} km</p>
              <p className="text-[10px] text-text-muted mt-1">{simResult.litersGas.toFixed(2)} Litros</p>
            </div>
            <div className="bg-bg-card p-4 rounded-2xl border border-border-subtle shadow-sm">
              <p className="text-[10px] font-bold text-text-muted uppercase mb-2">Autonomia Etanol (R$ {simResult.amount})</p>
              <p className="text-xl font-bold text-text-main">{simResult.autonomyEth.toFixed(1)} km</p>
              <p className="text-[10px] text-text-muted mt-1">{simResult.litersEth.toFixed(2)} Litros</p>
            </div>
          </div>

          <div className="bg-brand-500/10 p-4 rounded-2xl flex gap-3 border border-brand-500/20">
            <Info className="text-brand-500 shrink-0" size={20} />
            <p className="text-xs text-text-muted leading-relaxed">
              {simResult.best === 'ethanol' 
                ? "O etanol é mais vantajoso financeiramente, mas lembre-se que a gasolina oferece maior autonomia, o que pode ser melhor em trechos com poucos postos."
                : "A gasolina é a melhor escolha tanto por custo quanto por autonomia para este cenário."}
            </p>
          </div>
        </motion.div>
      )}
    </div>
  );

  const renderFueling = () => (
    <div className="space-y-6 pb-24">
      <header>
        <h1 className="text-2xl font-bold text-text-main">Abastecer</h1>
        <p className="text-sm text-text-muted">Registre um novo abastecimento</p>
      </header>
      
      {!selectedVehicle ? (
        <div className="bg-bg-card p-8 rounded-2xl border border-border-subtle text-center">
          <Car className="mx-auto text-text-muted mb-4 opacity-50" size={48} />
          <p className="text-text-muted font-medium">Selecione um veículo para registrar abastecimento</p>
          <button onClick={() => setShowVehicleForm(true)} className="mt-4 text-brand-500 font-bold">Cadastrar Veículo</button>
        </div>
      ) : (
        <div className="bg-bg-card p-6 rounded-2xl border border-border-subtle shadow-sm space-y-4">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-text-muted uppercase">Quilometragem Atual (km)</label>
            <input 
              type="number" 
              value={fKm}
              onChange={(e) => setFKm(e.target.value)}
              placeholder={selectedVehicle?.odometer.toString()}
              className="w-full bg-bg-main border-none rounded-xl p-3 text-lg font-bold text-text-main focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-text-muted uppercase">Combustível</label>
            <div className="flex gap-2">
              {['gasoline', 'ethanol'].map((f) => (
                <button
                  key={f}
                  onClick={() => setFType(f as any)}
                  className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all border-2 ${f === fType ? (f === 'gasoline' ? 'border-accent-500 text-accent-500 bg-accent-500/10' : 'border-brand-500 text-brand-500 bg-brand-500/10') : 'border-border-subtle text-text-muted bg-bg-main'}`}
                >
                  {f === 'gasoline' ? 'Gasolina' : 'Etanol'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-text-muted uppercase">Litros</label>
              <input 
                type="number" 
                step="0.01"
                value={fLiters}
                onChange={(e) => setFLiters(e.target.value)}
                className="w-full bg-bg-main border-none rounded-xl p-3 text-lg font-bold text-text-main focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-text-muted uppercase">Preço/L (R$)</label>
              <input 
                type="number" 
                step="0.01"
                value={fPrice}
                onChange={(e) => setFPrice(e.target.value)}
                className="w-full bg-bg-main border-none rounded-xl p-3 text-lg font-bold text-text-main focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-text-muted uppercase">Posto / Local</label>
            <input 
              type="text" 
              value={fStation}
              onChange={(e) => setFStation(e.target.value)}
              placeholder="Ex: Posto Ipiranga"
              className="w-full bg-bg-main border-none rounded-xl p-3 text-sm font-bold text-text-main focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <button 
            onClick={handleSaveFueling}
            className="w-full bg-brand-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-brand-900/20 active:scale-95 transition-transform"
          >
            Salvar Abastecimento
          </button>
        </div>
      )}
    </div>
  );

  const renderMaintenance = () => (
    <div className="space-y-6 pb-24">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-text-main">Oficina</h1>
          <p className="text-sm text-text-muted">Controle de manutenções</p>
        </div>
        <button 
          onClick={() => setShowMaintForm(!showMaintForm)}
          className={`p-2 rounded-xl shadow-lg transition-all ${showMaintForm ? 'bg-bg-card text-text-muted border border-border-subtle' : 'bg-brand-600 text-white shadow-brand-900/20'}`}
        >
          {showMaintForm ? <History size={20} /> : <Plus size={20} />}
        </button>
      </header>

      {showMaintForm ? (
        <div className="bg-bg-card p-6 rounded-2xl border border-border-subtle shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-text-main">Nova Manutenção</h3>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-text-muted uppercase">Tipo de Serviço</label>
            <input 
              type="text" 
              value={mType}
              onChange={(e) => setMType(e.target.value)}
              placeholder="Ex: Troca de Óleo"
              className="w-full bg-bg-main border-none rounded-xl p-3 text-sm font-bold text-text-main focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-text-muted uppercase">Data</label>
              <input 
                type="date" 
                value={mDate}
                onChange={(e) => setMDate(e.target.value)}
                className="w-full bg-bg-main border-none rounded-xl p-3 text-sm font-bold text-text-main focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-text-muted uppercase">KM Atual</label>
              <input 
                type="number" 
                value={mKm}
                onChange={(e) => setMKm(e.target.value)}
                placeholder={selectedVehicle?.odometer.toString()}
                className="w-full bg-bg-main border-none rounded-xl p-3 text-sm font-bold text-text-main focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-text-muted uppercase">Próxima KM</label>
              <input 
                type="number" 
                value={mNextKm}
                onChange={(e) => setMNextKm(e.target.value)}
                className="w-full bg-bg-main border-none rounded-xl p-3 text-sm font-bold text-text-main focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-text-muted uppercase">Custo (R$)</label>
              <input 
                type="number" 
                value={mCost}
                onChange={(e) => setMCost(e.target.value)}
                className="w-full bg-bg-main border-none rounded-xl p-3 text-sm font-bold text-text-main focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-text-muted uppercase">Detalhes</label>
            <textarea 
              value={mDetails}
              onChange={(e) => setMDetails(e.target.value)}
              className="w-full bg-bg-main border-none rounded-xl p-3 text-sm font-medium text-text-main focus:ring-2 focus:ring-brand-500 min-h-[80px]"
            />
          </div>
          <button 
            onClick={handleSaveMaintenance}
            className="w-full bg-brand-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-brand-900/20 active:scale-95 transition-transform"
          >
            Salvar Manutenção
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {maintenances.filter(m => m.next_km && m.next_km > (selectedVehicle?.odometer || 0)).slice(0, 1).map(m => (
            <div key={m.id} className="bg-bg-card p-4 rounded-2xl border border-border-subtle shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 bg-accent-500/10 text-accent-500 rounded-xl flex items-center justify-center shrink-0">
                <AlertCircle size={24} />
              </div>
              <div className="flex-1">
                <p className="text-[10px] font-bold text-accent-500 uppercase">Próximo Alerta</p>
                <h4 className="text-sm font-bold text-text-main">{m.type}</h4>
                <p className="text-xs text-text-muted">Em {m.next_km - (selectedVehicle?.odometer || 0)} km</p>
              </div>
              <ChevronRight size={16} className="text-text-muted" />
            </div>
          ))}

          <h3 className="text-sm font-bold text-text-main mt-6">Histórico Recente</h3>
          {maintenances.length === 0 ? (
            <p className="text-center py-8 text-text-muted text-xs italic">Nenhuma manutenção registrada</p>
          ) : (
            maintenances.map((m) => (
              <div key={m.id} className="bg-bg-card p-4 rounded-2xl border border-border-subtle shadow-sm space-y-3">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-bg-main text-text-muted rounded-lg">
                      <Wrench size={14} />
                    </div>
                    <span className="text-xs font-bold text-text-main">{m.type}</span>
                  </div>
                  <span className="text-[10px] font-bold text-text-muted">{new Date(m.date_execution).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-[10px] text-text-muted uppercase">Quilometragem</p>
                    <p className="text-sm font-bold text-text-main">{m.km_execution.toLocaleString()} km</p>
                  </div>
                  <p className="text-sm font-bold text-brand-500">R$ {m.cost.toFixed(2)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );

  const renderHistory = () => {
    const combinedHistory = [
      ...fuelings.map(f => ({ ...f, hType: 'fueling' as const, sortDate: new Date(f.date) })),
      ...maintenances.map(m => ({ ...m, hType: 'maintenance' as const, sortDate: new Date(m.date_execution) }))
    ].sort((a, b) => b.sortDate.getTime() - a.sortDate.getTime());

    const filteredHistory = combinedHistory.filter(item => {
      if (historyFilter === 'Todos') return true;
      if (historyFilter === 'Abastecimentos') return item.hType === 'fueling';
      if (historyFilter === 'Manutenções') return item.hType === 'maintenance';
      return true;
    });

    return (
      <div className="space-y-6 pb-24">
        <header className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-text-main">Histórico</h1>
            <p className="text-sm text-text-muted">Suas atividades recentes</p>
          </div>
          <button 
            onClick={handleResetHistory}
            className="p-2 bg-bg-card text-accent-500 rounded-xl border border-border-subtle hover:bg-accent-500/10 transition-colors"
            title="Resetar Histórico"
          >
            <History size={20} />
          </button>
        </header>

        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {['Todos', 'Abastecimentos', 'Manutenções'].map((f) => (
            <button 
              key={f} 
              onClick={() => setHistoryFilter(f)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${f === historyFilter ? 'bg-brand-600 text-white' : 'bg-bg-card text-text-muted border border-border-subtle'}`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {filteredHistory.length === 0 ? (
            <div className="text-center py-12 opacity-50">
              <History size={48} className="mx-auto mb-4" />
              <p className="text-sm font-medium">Nenhuma atividade encontrada</p>
            </div>
          ) : (
            filteredHistory.map((item: any) => (
              <div key={item.id + item.hType} className="bg-bg-card p-4 rounded-2xl border border-border-subtle shadow-sm flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.hType === 'fueling' ? 'bg-brand-500/10 text-brand-500' : 'bg-accent-500/10 text-accent-500'}`}>
                  {item.hType === 'fueling' ? <Fuel size={20} /> : <Wrench size={20} />}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <h4 className="text-sm font-bold text-text-main">
                      {item.hType === 'fueling' ? 'Abastecimento' : item.type}
                    </h4>
                    <span className="text-[10px] text-text-muted">
                      {new Date(item.sortDate).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-text-muted">
                    {item.hType === 'fueling' ? `${item.station || 'Posto'} • ${item.liters}L` : item.details || 'Serviço realizado'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-text-main">R$ {(item.total_value || item.cost || 0).toFixed(2)}</p>
                  {item.hType === 'fueling' && item.consumption_real > 0 && (
                    <p className="text-[10px] text-brand-500 font-bold">{item.consumption_real.toFixed(1)} km/L</p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-main flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <TrendingUp className="text-brand-500" size={32} />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-main font-sans text-text-main max-w-md mx-auto relative overflow-hidden shadow-2xl border-x border-border-subtle">
      <main className="p-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab + (showVehicleForm ? '-form' : '')}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
          >
            {showVehicleForm ? renderVehicleForm() : (
              <>
                {activeTab === 'dashboard' && renderDashboard()}
                {activeTab === 'simulator' && renderSimulator()}
                {activeTab === 'fueling' && renderFueling()}
                {activeTab === 'maintenance' && renderMaintenance()}
                {activeTab === 'history' && renderHistory()}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <BottomNav 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        showVehicleForm={showVehicleForm}
        setShowVehicleForm={setShowVehicleForm}
      />
    </div>
  );
}
