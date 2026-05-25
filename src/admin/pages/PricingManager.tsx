import React, { useState, useEffect } from "react";
import { collection, onSnapshot, doc, setDoc, deleteDoc, updateDoc, addDoc, serverTimestamp } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../../lib/firebase";
import { showToast } from "../../components/Toast";
import { IndianRupee, Plus, Trash2, Check, X, Tag, Settings, Eye, EyeOff, Sparkles, HelpCircle } from "lucide-react";

interface PricingRule {
  id: string; // "weekday" | "friday" | "weekend"
  type: "weekday" | "friday" | "weekend";
  label: string;
  basePrice: number;
  baseGuestCount: number;
  extraGuestPrice: number;
  maxGuests: number;
  isActive: boolean;
}

interface PricingSettings {
  showPricingToUsers: boolean;
}

interface AddonPricing {
  id: string;
  name: string;
  price: number;
  unit: "per_event" | "per_person" | "per_night";
  isActive: boolean;
}

export function PricingManager() {
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<PricingSettings>({ showPricingToUsers: true });
  
  // Three fixed rules
  const [rules, setRules] = useState<Record<string, PricingRule>>({
    weekday: { id: "weekday", type: "weekday", label: "Weekday (Mon–Thu)", basePrice: 8000, baseGuestCount: 10, extraGuestPrice: 1000, maxGuests: 20, isActive: true },
    friday: { id: "friday", type: "friday", label: "Friday Special", basePrice: 12000, baseGuestCount: 10, extraGuestPrice: 1000, maxGuests: 20, isActive: true },
    weekend: { id: "weekend", type: "weekend", label: "Weekend (Sat–Sun)", basePrice: 15000, baseGuestCount: 10, extraGuestPrice: 1000, maxGuests: 20, isActive: true },
  });

  const [addonPrices, setAddonPrices] = useState<AddonPricing[]>([]);

  // Addon form state
  const [showAddAddon, setShowAddAddon] = useState(false);
  const [addonName, setAddonName] = useState("");
  const [addonPrice, setAddonPrice] = useState<number>(1000);
  const [addonUnit, setAddonUnit] = useState<"per_event" | "per_person" | "per_night">("per_event");

  // Calculator preview states
  const [calcStart, setCalcStart] = useState("");
  const [calcEnd, setCalcEnd] = useState("");
  const [calcGuests, setCalcGuests] = useState<number>(10);
  const [calcSelectedAddons, setCalcSelectedAddons] = useState<string[]>([]);
  const [calculatedQuote, setCalculatedQuote] = useState<number | null>(null);
  const [calculatorLogs, setCalculatorLogs] = useState<string[]>([]);

  useEffect(() => {
    // Realtime listen for both rules & settings inside "pricing" collection
    const unsubPricing = onSnapshot(collection(db, "pricing"), (snapshot) => {
      const updatedRules = { ...rules };
      snapshot.docs.forEach((doc) => {
        const data = doc.data();
        if (doc.id === "settings") {
          setSettings(data as PricingSettings);
        } else if (["weekday", "friday", "weekend"].includes(doc.id)) {
          updatedRules[doc.id] = { id: doc.id, ...data } as PricingRule;
        }
      });
      setRules(updatedRules);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "pricing");
    });

    // Real-time listen for addons
    const unsubAddons = onSnapshot(collection(db, "addonPricing"), (snapshot) => {
      const list = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as AddonPricing[];
      setAddonPrices(list);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "addonPricing");
    });

    return () => {
      unsubPricing();
      unsubAddons();
    };
  }, []);

  // Update rule settings
  const handleUpdateRuleField = (type: string, field: keyof PricingRule, value: any) => {
    setRules(prev => ({
      ...prev,
      [type]: {
        ...prev[type],
        [field]: value
      }
    }));
  };

  // Persist rule to Firestore
  const handleSaveRule = async (type: "weekday" | "friday" | "weekend") => {
    try {
      const ruleData = rules[type];
      await setDoc(doc(db, "pricing", type), {
        ...ruleData,
        updatedAt: serverTimestamp()
      }, { merge: true });
      showToast(`Rule "${ruleData.label}" updated successfully!`);
    } catch (err: any) {
      showToast(`Save failed: ${err.message}`, "error");
    }
  };

  // Toggle showPricingToUsers switch index doc
  const handleToggleVisibility = async () => {
    const newVal = !settings.showPricingToUsers;
    try {
      await setDoc(doc(db, "pricing", "settings"), {
        showPricingToUsers: newVal
      }, { merge: true });
      showToast(`Client pricing visibility ${newVal ? "ENABLED" : "DISABLED"}`);
    } catch (err: any) {
      showToast(`Visibility toggle failed: ${err.message}`, "error");
    }
  };

  // Seed default rules if MongoDB or Firestore is clean
  const handleInitializeDefaults = async () => {
    try {
      setLoading(true);
      await setDoc(doc(db, "pricing", "settings"), { showPricingToUsers: true });
      
      const defaultRules: Record<string, Omit<PricingRule, "id">> = {
        weekday: { type: "weekday", label: "Weekday (Mon–Thu)", basePrice: 8000, baseGuestCount: 10, extraGuestPrice: 1000, maxGuests: 20, isActive: true },
        friday: { type: "friday", label: "Friday Special", basePrice: 12000, baseGuestCount: 10, extraGuestPrice: 1000, maxGuests: 20, isActive: true },
        weekend: { type: "weekend", label: "Weekend (Sat–Sun)", basePrice: 15000, baseGuestCount: 10, extraGuestPrice: 1000, maxGuests: 20, isActive: true },
      };

      for (const [key, val] of Object.entries(defaultRules)) {
        await setDoc(doc(db, "pricing", key), {
          ...val,
          id: key,
          updatedAt: serverTimestamp()
        });
      }

      showToast("Primary luxury pricing templates successfully initialized.");
    } catch (err: any) {
      showToast("Seeding failed: " + err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  // Add new service addon
  const handleAddAddon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addonName) return;

    try {
      await addDoc(collection(db, "addonPricing"), {
        name: addonName,
        price: Number(addonPrice),
        unit: addonUnit,
        isActive: true,
        updatedAt: serverTimestamp()
      });
      showToast("Optional service rate registered.");
      setAddonName("");
      setAddonPrice(1000);
      setShowAddAddon(false);
    } catch (err: any) {
      showToast(`Failed to add service: ${err.message}`, "error");
    }
  };

  const handleToggleAddon = async (id: string, currentVal: boolean) => {
    try {
      await updateDoc(doc(db, "addonPricing", id), {
        isActive: !currentVal,
        updatedAt: serverTimestamp()
      });
      showToast("Optional service updated.");
    } catch (err: any) {
      showToast(`Toggle failed: ${err.message}`, "error");
    }
  };

  const handleDeleteAddon = async (id: string, name: string) => {
    if (!window.confirm(`Delete service "${name}"?`)) return;
    try {
      await deleteDoc(doc(db, "addonPricing", id));
      showToast("Service deleted.");
    } catch (err: any) {
      showToast(`Delete failed: ${err.message}`, "error");
    }
  };

  // Elite pricing breakdown simulator
  const runQuoteCalculation = () => {
    if (!calcStart || !calcEnd) {
      showToast("Please supply stay bounds for quote simulation.", "info");
      return;
    }

    const start = new Date(calcStart);
    const end = new Date(calcEnd);

    if (start >= end) {
      showToast("Checkout must exist past check-in.", "error");
      return;
    }

    const totalNights = Math.round((end.getTime() - start.getTime()) / 86400000);
    const logs: string[] = [];

    let totalWeekdayNights = 0;
    let totalFridayNights = 0;
    let totalWeekendNights = 0;

    let weekdayBasePaid = 0;
    let fridayBasePaid = 0;
    let weekendBasePaid = 0;

    let totalExtraGuestCharges = 0;
    let extraGuestsMatchedCount = 0;

    const currentPtr = new Date(start);

    while (currentPtr < end) {
      const dateStr = currentPtr.toISOString().split("T")[0];
      const dayOfWeek = currentPtr.getDay(); // 0=Sun, 1=Mon, ..., 5=Fri, 6=Sat

      let activeRule: PricingRule;
      let typeLabel = "";

      if (dayOfWeek === 5) {
        activeRule = rules.friday;
        typeLabel = "Friday";
      } else if (dayOfWeek === 6 || dayOfWeek === 0) {
        activeRule = rules.weekend;
        typeLabel = "Weekend";
      } else {
        activeRule = rules.weekday;
        typeLabel = "Weekday";
      }

      // Check if active, warning fallback
      const baseCost = activeRule.isActive ? activeRule.basePrice : 8000;
      let extraCharge = 0;
      let extraGuests = 0;

      if (calcGuests > activeRule.baseGuestCount) {
        extraGuests = calcGuests - activeRule.baseGuestCount;
        extraCharge = extraGuests * activeRule.extraGuestPrice;
      }

      if (dayOfWeek === 5) {
        totalFridayNights++;
        fridayBasePaid += baseCost;
      } else if (dayOfWeek === 6 || dayOfWeek === 0) {
        totalWeekendNights++;
        weekendBasePaid += baseCost;
      } else {
        totalWeekdayNights++;
        weekdayBasePaid += baseCost;
      }

      totalExtraGuestCharges += extraCharge;
      if (extraGuests > 0) {
        extraGuestsMatchedCount = extraGuests;
      }

      const totalNightPrice = baseCost + extraCharge;
      const extraText = extraCharge > 0 ? ` (+₹${extraCharge.toLocaleString("en-IN")} extra guests)` : "";
      logs.push(`${dateStr} (${currentPtr.toLocaleDateString("en", { weekday: "short" })}): Base ₹${baseCost.toLocaleString("en-IN")}${extraText} = ₹${totalNightPrice.toLocaleString("en-IN")} [${activeRule.label}]`);

      currentPtr.setDate(currentPtr.getDate() + 1);
    }

    // Addons
    let addonsCost = 0;
    calcSelectedAddons.forEach(id => {
      const add = addonPrices.find(a => a.id === id);
      if (add) {
        let cost = 0;
        if (add.unit === "per_event") {
          cost = add.price;
        } else if (add.unit === "per_person") {
          cost = add.price * calcGuests;
        } else if (add.unit === "per_night") {
          cost = add.price * totalNights;
        }
        addonsCost += cost;
        logs.push(`Service: "${add.name}": ₹${cost.toLocaleString("en-IN")} (${add.unit.replace("_", " ")})`);
      }
    });

    const totalStayBase = weekdayBasePaid + fridayBasePaid + weekendBasePaid;
    const grandTotal = totalStayBase + totalExtraGuestCharges + addonsCost;

    // Structured user breakdown summary
    logs.push(`----------------------------------------`);
    const breakdownMsg = [
      totalWeekdayNights > 0 ? `${totalWeekdayNights} weekday night(s) × ₹${rules.weekday.basePrice.toLocaleString("en-IN")}` : "",
      totalFridayNights > 0 ? `${totalFridayNights} Friday night(s) × ₹${rules.friday.basePrice.toLocaleString("en-IN")}` : "",
      totalWeekendNights > 0 ? `${totalWeekendNights} weekend night(s) × ₹${rules.weekend.basePrice.toLocaleString("en-IN")}` : "",
      extraGuestsMatchedCount > 0 ? `${extraGuestsMatchedCount} extra guest(s) × ${totalNights} night(s) × ₹${rules.weekday.extraGuestPrice.toLocaleString("en-IN")}/night` : ""
    ].filter(Boolean).join(" + ");

    logs.push(`Breakdown: ${breakdownMsg}`);
    logs.push(`Services Addons: ₹${addonsCost.toLocaleString("en-IN")}`);
    logs.push(`GRAND ESTIMATE STAY QUOTE: ₹${grandTotal.toLocaleString("en-IN")}`);

    setCalculatedQuote(grandTotal);
    setCalculatorLogs(logs);
  };

  const handleSelectAddonToggle = (id: string) => {
    if (calcSelectedAddons.includes(id)) {
      setCalcSelectedAddons(calcSelectedAddons.filter(item => item !== id));
    } else {
      setCalcSelectedAddons([...calcSelectedAddons, id]);
    }
  };

  return (
    <div id="pricing-manager-root" className="space-y-8 animate-fade-in pb-12">
      {/* HEADER & SWITCH */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#5A4A3A]/20 pb-6">
        <div>
          <h2 className="font-cinzel text-2xl font-semibold tracking-wider text-[#F0E8D8] uppercase font-bold">
            Stay Rates & Pricing Manager
          </h2>
          <p className="font-cormorant italic text-base text-[#A89880]">
            Configure tiered pricing models based on check-in weekdays, Fridays, and weekends alongside user visibility switches.
          </p>
        </div>

        {/* PERSISTENT SWITCH */}
        <div className="bg-[#1D120B] border border-[#C8860A]/30 rounded-xl px-5 py-3 flex items-center justify-between gap-6 shadow-md">
          <div className="flex items-center gap-3">
            {settings.showPricingToUsers ? (
              <Eye className="w-5 h-5 text-emerald-400" />
            ) : (
              <EyeOff className="w-5 h-5 text-[#A89880]" />
            )}
            <div>
              <p className="font-cinzel text-[10px] tracking-wider uppercase font-bold text-[#F0E8D8]">
                Show pricing to users
              </p>
              <p className="font-sans text-[9px] text-[#A89880]">
                {settings.showPricingToUsers ? "Dynamic estimated stays are shown" : "Rates are hidden, only availability is visible"}
              </p>
            </div>
          </div>

          <button
            onClick={handleToggleVisibility}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
              settings.showPricingToUsers ? "bg-[#7A1C1C]" : "bg-neutral-800"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-[#F0E8D8] shadow ring-0 transition duration-200 ease-in-out ${
                settings.showPricingToUsers ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* THREE FIXED RULES SECTION */}
        <div className="xl:col-span-2 space-y-8">
          
          <div className="flex items-center justify-between">
            <h3 className="font-cinzel text-sm uppercase tracking-widest text-[#E8A832] font-semibold">
              Weekend / Weekday Base Tier Structures
            </h3>
            
            <button
              onClick={handleInitializeDefaults}
              className="px-3.5 py-1.5 bg-neutral-900 border border-[#5A4A3A]/40 rounded text-[9px] uppercase tracking-wider font-semibold text-[#A89880] hover:text-[#F0E8D8] hover:border-[#C8860A] transition-all"
            >
              Reset to Luxury Templates
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(["weekday", "friday", "weekend"] as const).map((type) => {
              const rule = rules[type];
              if (!rule) return null;

              return (
                <div key={type} className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-5 shadow-xl flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-[#5A4A3A]/20 pb-2">
                      <span className="font-cinzel text-xs font-bold text-[#F0E8D8] uppercase tracking-wider">
                        {rule.label}
                      </span>
                      <button
                        onClick={() => handleUpdateRuleField(type, "isActive", !rule.isActive)}
                        className={`px-2 py-0.5 text-[8px] uppercase tracking-wider font-bold rounded ${
                          rule.isActive ? "bg-emerald-950/40 text-emerald-400" : "bg-red-950/40 text-red-400"
                        }`}
                      >
                        {rule.isActive ? "Active" : "Disabled"}
                      </button>
                    </div>

                    <div className="space-y-2 text-xs font-sans">
                      <div>
                        <label className="block text-[10px] text-[#A89880] uppercase tracking-wider mb-1 font-semibold">
                          Custom Card Title
                        </label>
                        <input
                          type="text"
                          value={rule.label}
                          onChange={(e) => handleUpdateRuleField(type, "label", e.target.value)}
                          className="w-full bg-[#090705] text-[#F0E8D8] border border-[#5A4A3A]/50 px-2 py-1.5 rounded focus:border-[#C8860A] focus:outline-none text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] text-[#A89880] uppercase tracking-wider mb-1 font-semibold">
                          Base Price (₹)
                        </label>
                        <input
                          type="number"
                          value={rule.basePrice}
                          onChange={(e) => handleUpdateRuleField(type, "basePrice", Number(e.target.value))}
                          className="w-full bg-[#090705] text-[#F0E8D8] border border-[#5A4A3A]/50 px-2 py-1.5 rounded focus:border-[#C8860A] focus:outline-none text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[9px] text-[#A89880] uppercase tracking-wider mb-1 font-semibold">
                            Base Guests
                          </label>
                          <input
                            type="number"
                            value={rule.baseGuestCount}
                            onChange={(e) => handleUpdateRuleField(type, "baseGuestCount", Number(e.target.value))}
                            className="w-full bg-[#090705] text-[#F0E8D8] border border-[#5A4A3A]/50 px-2 py-1.5 rounded text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] text-[#A89880] uppercase tracking-wider mb-1 font-semibold">
                            Max Guests
                          </label>
                          <input
                            type="number"
                            value={rule.maxGuests}
                            onChange={(e) => handleUpdateRuleField(type, "maxGuests", Number(e.target.value))}
                            className="w-full bg-[#090705] text-[#F0E8D8] border border-[#5A4A3A]/50 px-2 py-1.5 rounded text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] text-[#A89880] uppercase tracking-wider mb-1 font-semibold">
                          Extra Guest Cost (₹/head)
                        </label>
                        <input
                          type="number"
                          value={rule.extraGuestPrice}
                          onChange={(e) => handleUpdateRuleField(type, "extraGuestPrice", Number(e.target.value))}
                          className="w-full bg-[#090705] text-[#F0E8D8] border border-[#5A4A3A]/50 px-2 py-1.5 rounded text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleSaveRule(type)}
                    className="w-full py-2 bg-[#7A1C1C] hover:bg-[#A82828] text-white rounded font-sans text-[10px] uppercase tracking-wider font-bold transition-all"
                  >
                    Save Changes
                  </button>
                </div>
              );
            })}
          </div>

          {/* VILLA SERVICE ADDONS SECTION */}
          <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#5A4A3A]/30 pb-4 mb-6">
              <h3 className="font-cinzel text-sm uppercase tracking-widest text-[#F0E8D8] font-bold">
                Elite Add-On Experiences & Services
              </h3>
              <button
                onClick={() => setShowAddAddon(!showAddAddon)}
                className="flex items-center gap-1 bg-[#7A1C1C] hover:bg-[#A82828] text-white px-3 py-1.5 rounded-md text-[10px] uppercase font-bold tracking-wider"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Experience Charge</span>
              </button>
            </div>

            {/* INLINE ADD FORM */}
            {showAddAddon && (
              <form onSubmit={handleAddAddon} className="bg-[#221409]/40 border border-[#C8860A]/30 rounded-lg p-4 mb-6 space-y-4 text-xs font-sans">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[#A89880] uppercase tracking-wider mb-1 font-semibold">Name</label>
                    <input
                      type="text"
                      value={addonName}
                      onChange={(e) => setAddonName(e.target.value)}
                      placeholder="e.g. In-Villa BBQ Party setup"
                      required
                      className="w-full bg-[#090705] text-[#F0E8D8] px-3 py-2 rounded border border-[#5A4A3A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[#A89880] uppercase tracking-wider mb-1 font-semibold">Price (₹)</label>
                    <input
                      type="number"
                      value={addonPrice}
                      onChange={(e) => setAddonPrice(Number(e.target.value))}
                      placeholder="Price"
                      required
                      className="w-full bg-[#090705] text-[#F0E8D8] px-3 py-2 rounded border border-[#5A4A3A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[#A89880] uppercase tracking-wider mb-1 font-semibold">Billing Frequency</label>
                    <select
                      value={addonUnit}
                      onChange={(e) => setAddonUnit(e.target.value as any)}
                      className="w-full bg-[#090705] text-[#F0E8D8] px-3 py-2 rounded border border-[#5A4A3A] focus:outline-none"
                    >
                      <option value="per_event">Flat Rate (Per stay/event)</option>
                      <option value="per_person">Rate Per Person (Total stay)</option>
                      <option value="per_night">Rate Per Night (Of stay)</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddAddon(false)}
                    className="px-3.5 py-1.5 bg-[#160E08] text-[#A89880] rounded border border-[#5A4A3A]/40 uppercase text-[10px] font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-[#7A1C1C] text-white rounded uppercase text-[10px] font-bold"
                  >
                    Save Experience
                  </button>
                </div>
              </form>
            )}

            {/* SERVICES TABLE */}
            {addonPrices.length === 0 ? (
              <p className="text-center text-xs py-8 text-[#A89880]">No additional bespoke hospitality services registered.</p>
            ) : (
              <div className="overflow-x-auto text-xs font-sans">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#5A4A3A]/30">
                      <th className="py-2.5 uppercase text-[#A89880] tracking-wider font-semibold">Experience Topic</th>
                      <th className="py-2.5 uppercase text-[#A89880] tracking-wider font-semibold">Billing Frequency</th>
                      <th className="py-2.5 uppercase text-[#A89880] tracking-wider font-semibold text-right">Price Rate</th>
                      <th className="py-2.5 uppercase text-[#A89880] tracking-wider font-semibold text-center whitespace-nowrap">Auto Active</th>
                      <th className="py-2.5 uppercase text-[#A89880] tracking-wider font-semibold text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#5A4A3A]/10">
                    {addonPrices.map((add) => (
                      <tr key={add.id} className="hover:bg-[#090705]/20">
                        <td className="py-3 font-semibold text-[#F0E8D8]">{add.name}</td>
                        <td className="py-3 text-[10px] uppercase font-medium text-[#A89880]">
                          {add.unit.replace("_", " ")}
                        </td>
                        <td className="py-3 text-right font-bold text-[#F0E8D8] font-mono">₹{add.price.toLocaleString("en-IN")}</td>
                        <td className="py-3 text-center">
                          <button
                            onClick={() => handleToggleAddon(add.id, add.isActive)}
                            className={`px-2 py-1 text-[9px] uppercase font-bold tracking-wider rounded ${
                              add.isActive ? "bg-emerald-950/45 text-emerald-400 border border-emerald-500/30" : "bg-red-950/45 text-red-400 border border-red-500/30"
                            }`}
                          >
                            {add.isActive ? "Active" : "Disabled"}
                          </button>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            onClick={() => handleDeleteAddon(add.id, add.name)}
                            className="p-1.5 rounded-md hover:bg-red-950/20 text-red-400 border border-transparent hover:border-red-900/30 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* QUOTE CALCULATOR PREVIEW SIDE PANEL */}
        <div className="bg-[#160E08] border border-[#5A4A3A]/40 rounded-xl p-6 shadow-2xl flex flex-col justify-between">
          <div>
            <div className="border-b border-[#5A4A3A]/30 pb-4 mb-6">
              <h3 className="font-cinzel text-sm uppercase tracking-widest text-[#E8A832] font-semibold flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#C8860A]" />
                Hospitality Quote Estimator
              </h3>
            </div>

            <div className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-[#A89880] uppercase tracking-wider mb-2 font-semibold">Check-In</label>
                <input
                  type="date"
                  value={calcStart}
                  onChange={(e) => setCalcStart(e.target.value)}
                  className="w-full bg-[#090705] text-[#F0E8D8] text-xs rounded-lg border border-[#5A4A3A] px-3 py-2.5 focus:border-[#C8860A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#A89880] uppercase tracking-wider mb-2 font-semibold">Check-Out</label>
                <input
                  type="date"
                  value={calcEnd}
                  onChange={(e) => setCalcEnd(e.target.value)}
                  className="w-full bg-[#090705] text-[#F0E8D8] text-xs rounded-lg border border-[#5A4A3A] px-3 py-2.5 focus:border-[#C8860A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#A89880] uppercase tracking-wider mb-2 font-semibold">Total Stayers Count</label>
                <input
                  type="number"
                  value={calcGuests}
                  onChange={(e) => setCalcGuests(Number(e.target.value))}
                  min={1}
                  max={25}
                  className="w-full bg-[#090705] text-[#F0E8D8] text-xs rounded-lg border border-[#5A4A3A] px-3 py-2.5 focus:border-[#C8860A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#A89880] uppercase tracking-wider mb-2 font-semibold">Included Experiences</label>
                <div className="space-y-2 max-h-[140px] overflow-y-auto bg-[#090705] border border-[#5A4A3A]/40 p-2.5 rounded-lg pr-1">
                  {addonPrices.filter(a => a.isActive).map(a => (
                    <label key={a.id} className="flex items-center gap-2 cursor-pointer font-medium select-none text-[#A89880] hover:text-[#F0E8D8]">
                      <input
                        type="checkbox"
                        checked={calcSelectedAddons.includes(a.id)}
                        onChange={() => handleSelectAddonToggle(a.id)}
                        className="accent-[#7A1C1C]"
                      />
                      <span>{a.name} (₹{a.price.toLocaleString("en-IN")})</span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                onClick={runQuoteCalculation}
                className="w-full bg-[#7A1C1C] hover:bg-[#A82828] text-[#F0E8D8] py-3 rounded-lg text-xs uppercase tracking-widest font-semibold transition-all mt-4"
              >
                Estimate Stays Charge
              </button>
            </div>
          </div>

          {calculatedQuote !== null && (
            <div className="mt-6 pt-4 border-t border-[#5A4A3A]/30 space-y-3">
              <span className="text-[9px] uppercase tracking-wider text-[#C8860A] font-serif font-semibold">
                Estimated In-Line Invoicing breakdown
              </span>
              <div className="bg-[#090705] p-3 rounded-lg border border-[#5A4A3A]/30 max-h-[250px] overflow-y-auto text-[10px] font-mono text-[#A89880] space-y-1">
                {calculatorLogs.map((log, idx) => (
                  <p key={idx} className={log.includes("GRAND ESTIMATE") ? "text-emerald-400 font-bold mt-1.5 pt-1.5 border-t border-[#5A4A3A]/30" : ""}>
                    {log}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
export default PricingManager;
