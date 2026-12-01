import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  MapPin,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Sun,
  Sunset,
  X,
} from 'lucide-react';
import { SCHOOL_LOCATIONS, ZONE_GROUPS, type SchoolLocation } from './data/locations';
import { CameraCommand, SchoolMapCanvas } from './scene/SchoolMapCanvas';

function formatThaiHour(hour: number): string {
  const whole = Math.floor(hour);
  const mins = Math.round((hour - whole) * 60);
  const hh = String(whole).padStart(2, '0');
  const mm = String(mins === 60 ? 0 : mins).padStart(2, '0');
  return `${hh}:${mm} น.`;
}

function getTimePhaseLabel(hour: number): string {
  if (hour >= 7 && hour < 16.5) return 'กลางวัน · แสงธรรมชาติ';
  if (hour >= 16.5 && hour < 19) return 'ยามเย็น · พระอาทิตย์ตก';
  if (hour >= 5.5 && hour < 7) return 'ยามเช้า · รุ่งอรุณ';
  return 'กลางคืน · เปิดไฟอาคารและไฟถนน';
}

export default function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<number>(10.5);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(true);
  const [cameraCommand, setCameraCommand] = useState<CameraCommand>({
    id: 'overview',
    nonce: 0,
  });

  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const isNightUI = timeOfDay >= 18.5 || timeOfDay < 6.0;

  const selectedLocation: SchoolLocation | null = useMemo(
    () => SCHOOL_LOCATIONS.find((l) => l.id === selectedId) ?? null,
    [selectedId]
  );

  const handleSelectLocation = useCallback((id: string) => {
    setSelectedId(id);
    setCameraCommand((prev) => ({ id, nonce: prev.nonce + 1 }));
  }, []);

  const handleResetOverview = useCallback(() => {
    setSelectedId(null);
    setCameraCommand((prev) => ({ id: 'overview', nonce: prev.nonce + 1 }));
  }, []);

  const handleStepLocation = useCallback(
    (delta: number) => {
      if (!selectedId) {
        handleSelectLocation(SCHOOL_LOCATIONS[0].id);
        return;
      }
      const idx = SCHOOL_LOCATIONS.findIndex((l) => l.id === selectedId);
      const nextIdx = (idx + delta + SCHOOL_LOCATIONS.length) % SCHOOL_LOCATIONS.length;
      handleSelectLocation(SCHOOL_LOCATIONS[nextIdx].id);
    },
    [selectedId, handleSelectLocation]
  );

  const panelSurface = isNightUI
    ? 'bg-slate-900/92 text-slate-100 border-slate-700/80 shadow-2xl'
    : 'bg-white/94 text-slate-900 border-slate-200/90 shadow-lg';

  const mutedText = isNightUI ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {/* Full-Viewport 3D WebGL Scene */}
      <SchoolMapCanvas
        timeOfDay={timeOfDay}
        cameraCommand={cameraCommand}
        showLabels={showLabels}
        labelRefs={labelRefs}
        onSelectLocation={handleSelectLocation}
      />

      {/* Floating 3D-Projected Thai Building Labels */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {SCHOOL_LOCATIONS.map((loc) => {
          const isSelected = selectedId === loc.id;
          return (
            <button
              key={loc.id}
              ref={(el) => {
                labelRefs.current[loc.id] = el;
              }}
              type="button"
              onClick={() => handleSelectLocation(loc.id)}
              style={{ opacity: 0 }}
              className={`group absolute left-0 top-0 flex flex-col items-center transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                isSelected ? 'z-20' : 'z-10'
              }`}
              title={`คลิกเพื่อดู ${loc.name}`}
            >
              <span
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap shadow-md transition-transform duration-150 group-hover:scale-105 ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : isNightUI
                      ? 'border-slate-600 bg-slate-900/95 text-slate-100 group-hover:border-emerald-400'
                      : 'border-slate-200 bg-white/95 text-slate-800 group-hover:border-emerald-500'
                }`}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-sm"
                  style={{ backgroundColor: isSelected ? '#ffffff' : loc.accentColor }}
                />
                <span className="font-display tracking-tight">{loc.shortName}</span>
              </span>
              <span
                className={`h-2.5 w-0.5 ${
                  isSelected
                    ? 'bg-emerald-600'
                    : isNightUI
                      ? 'bg-slate-500'
                      : 'bg-slate-400'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Top-Left Brand Header */}
      <header
        className={`pointer-events-auto absolute left-4 top-4 z-20 flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors duration-200 ${panelSurface}`}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
          <Building2 className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h1 className="font-display truncate text-base font-semibold leading-tight">
            โรงเรียนน้ำโสมพิทยาคม
          </h1>
          <p className={`truncate text-xs ${mutedText}`}>แผนที่โรงเรียน 3 มิติ · สไตล์ Low-Poly</p>
        </div>
        <div className="ml-2 flex items-center gap-1.5 border-l border-slate-200/40 pl-2.5">
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
              isNightUI
                ? 'hover:bg-slate-800 text-slate-200'
                : 'hover:bg-slate-100 text-slate-700'
            }`}
            title={showLabels ? 'ซ่อนป้ายชื่ออาคาร' : 'แสดงป้ายชื่ออาคาร'}
          >
            {showLabels ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{showLabels ? 'ซ่อนป้าย' : 'แสดงป้าย'}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsMenuOpen((v) => !v)}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              isNightUI
                ? 'hover:bg-slate-800 text-slate-200'
                : 'hover:bg-slate-100 text-slate-700'
            }`}
            title={isMenuOpen ? 'พับเมนูอาคาร' : 'เปิดเมนูอาคาร'}
          >
            {isMenuOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      {/* Left Menu: Building Directory */}
      {isMenuOpen && (
        <aside
          className={`pointer-events-auto absolute bottom-5 left-4 top-[78px] z-20 flex w-60 flex-col rounded-xl border transition-colors duration-200 ${panelSurface}`}
          aria-label="เมนูเลือกอาคารและสถานที่"
        >
          <div className="flex items-center justify-between border-b border-slate-200/30 px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-600" />
              <span className="font-display text-sm font-semibold">เลือกดูอาคาร</span>
            </div>
            <button
              type="button"
              onClick={handleResetOverview}
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                selectedId === null
                  ? 'bg-emerald-600 text-white'
                  : isNightUI
                    ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>ภาพรวม</span>
            </button>
          </div>

          <div className="campus-scroll flex-1 overflow-y-auto px-2.5 py-2.5">
            {ZONE_GROUPS.map((zone) => {
              const items = SCHOOL_LOCATIONS.filter((l) => l.zone === zone.id);
              return (
                <div key={zone.id} className="mb-3 last:mb-0">
                  <div
                    className={`px-2 pb-1 text-[11px] font-semibold tracking-wide ${mutedText}`}
                  >
                    {zone.label}
                  </div>
                  <div className="space-y-1">
                    {items.map((loc) => {
                      const active = selectedId === loc.id;
                      return (
                        <button
                          key={loc.id}
                          type="button"
                          onClick={() => handleSelectLocation(loc.id)}
                          className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                            active
                              ? 'bg-emerald-600 text-white font-medium shadow-sm'
                              : isNightUI
                                ? 'text-slate-200 hover:bg-slate-800'
                                : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-sm"
                            style={{
                              backgroundColor: active ? '#ffffff' : loc.accentColor,
                            }}
                          />
                          <span className="truncate">{loc.shortName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      )}

      {/* Right Control: Day / Night Time Bar */}
      <aside
        className={`pointer-events-auto absolute right-4 top-4 z-20 w-64 rounded-xl border p-3.5 transition-colors duration-200 ${panelSurface}`}
        aria-label="แถบปรับเวลากลางวันและกลางคืน"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isNightUI ? (
              <Moon className="h-4 w-4 text-amber-300" />
            ) : timeOfDay >= 16.5 ? (
              <Sunset className="h-4 w-4 text-orange-500" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" />
            )}
            <span className="font-display text-sm font-semibold">ช่วงเวลา</span>
          </div>
          <span className="font-mono text-sm font-semibold tabular-nums">
            {formatThaiHour(timeOfDay)}
          </span>
        </div>

        <p className={`mt-0.5 text-[11px] ${mutedText}`}>{getTimePhaseLabel(timeOfDay)}</p>

        <div className="mt-3">
          <input
            type="range"
            min={5}
            max={23}
            step={0.25}
            value={timeOfDay}
            onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
            aria-label="ปรับเวลากลางวันกลางคืน"
            className="time-slider w-full"
          />
          <div className={`mt-1 flex justify-between text-[10px] tabular-nums ${mutedText}`}>
            <span>05:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>23:00</span>
          </div>
        </div>

        <div
          className={`mt-3 grid grid-cols-3 gap-1 rounded-lg p-1 ${
            isNightUI ? 'bg-slate-800' : 'bg-slate-100'
          }`}
        >
          <button
            type="button"
            onClick={() => setTimeOfDay(10.5)}
            className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              timeOfDay >= 7 && timeOfDay < 16.5
                ? 'bg-white text-slate-900 shadow-sm'
                : isNightUI
                  ? 'text-slate-300 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sun className="h-3.5 w-3.5 text-amber-500" />
            <span>กลางวัน</span>
          </button>
          <button
            type="button"
            onClick={() => setTimeOfDay(17.5)}
            className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              timeOfDay >= 16.5 && timeOfDay < 18.5
                ? 'bg-white text-slate-900 shadow-sm'
                : isNightUI
                  ? 'text-slate-300 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sunset className="h-3.5 w-3.5 text-orange-500" />
            <span>เย็น</span>
          </button>
          <button
            type="button"
            onClick={() => setTimeOfDay(20.5)}
            className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              isNightUI
                ? 'bg-slate-900 text-amber-300 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Moon className="h-3.5 w-3.5 text-indigo-400" />
            <span>กลางคืน</span>
          </button>
        </div>
      </aside>

      {/* Bottom-Center Location Info Card OR Subtle Camera Hint */}
      {selectedLocation ? (
        <section
          className={`pointer-events-auto absolute bottom-5 left-1/2 z-20 w-[min(460px,92vw)] -translate-x-1/2 rounded-xl border p-4 transition-colors duration-200 ${panelSurface}`}
          aria-live="polite"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className={`flex items-center gap-2 text-xs ${mutedText}`}>
                <span>{selectedLocation.zoneLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedLocation.spec}</span>
              </div>
              <h2 className="font-display mt-0.5 text-base font-semibold leading-snug">
                {selectedLocation.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleResetOverview}
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                isNightUI
                  ? 'hover:bg-slate-800 text-slate-300'
                  : 'hover:bg-slate-100 text-slate-500'
              }`}
              title="ปิดรายละเอียด"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className={`mt-2 text-xs leading-relaxed ${mutedText}`}>
            {selectedLocation.description}
          </p>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/30 pt-2.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleStepLocation(-1)}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  isNightUI
                    ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>ก่อนหน้า</span>
              </button>
              <button
                type="button"
                onClick={() => handleStepLocation(1)}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  isNightUI
                    ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>ถัดไป</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleResetOverview}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-emerald-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>กลับมุมมองภาพรวม</span>
            </button>
          </div>
        </section>
      ) : (
        <div
          className={`pointer-events-none absolute bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-lg border px-3.5 py-1.5 text-xs whitespace-nowrap transition-colors duration-200 ${panelSurface}`}
        >
          ลากเพื่อหมุน 360° · เลื่อนลูกกลิ้งเพื่อซูม · คลิกขวาเพื่อเลื่อน · คลิกป้ายชื่ออาคารเพื่อซูมเข้า
        </div>
      )}
    </div>
  );
}
