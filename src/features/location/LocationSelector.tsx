import React from 'react';
import { MapPin } from 'lucide-react';
import { DistrictSelector } from './DistrictSelector';
import { getLocationDatasetMetadata } from './locationService';
import { StateSelector } from './StateSelector';
import { SubdistrictSelector } from './SubdistrictSelector';
import type { LocationSelection } from '../../types';

interface LocationSelectorProps {
  value: LocationSelection;
  onChange: (next: LocationSelection) => void;
  labels: {
    countryLabel: string;
    stateLabel: string;
    statePlaceholder: string;
    districtLabel: string;
    districtPlaceholder: string;
    subdistrictLabel: string;
    subdistrictPlaceholder: string;
    villageLabel: string;
    villagePlaceholder: string;
    pinCodeLabel: string;
    pinCodePlaceholder: string;
  };
  showSubdistrict?: boolean;
  showVillageAndPin?: boolean;
}

export const LocationSelector: React.FC<LocationSelectorProps> = ({
  value,
  onChange,
  labels,
  showSubdistrict = true,
  showVillageAndPin = true,
}) => {
  const metadata = getLocationDatasetMetadata();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5EBE97]">
          <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {labels.countryLabel}:{' '}
            <strong className="text-[#D6F7E8]">{value.country || 'India'}</strong>
          </span>
        </div>
        <span className="text-[0.6875rem] text-[#82B3A0] font-mono tabular-nums">
          LGD {metadata.lastUpdated} · {metadata.counts.states} States,{' '}
          {metadata.counts.unionTerritories} UTs, {metadata.counts.districts} Districts
        </span>
      </div>

      {/* Step 2 & Step 3: State/UT -> District (cascading reset) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StateSelector
          id="farm-state-selector"
          label={labels.stateLabel}
          placeholder={labels.statePlaceholder}
          valueCode={value.stateCode}
          required
          onChange={(st) => {
            if (!st) {
              onChange({
                country: 'India',
                stateCode: '',
                stateName: '',
                districtCode: '',
                districtName: '',
                subdistrictCode: '',
                subdistrictName: '',
                village: '',
                pinCode: '',
              });
              return;
            }
            const changed = st.code !== value.stateCode;
            onChange({
              ...value,
              country: 'India',
              stateCode: st.code,
              stateName: st.name,
              districtCode: changed ? '' : value.districtCode,
              districtName: changed ? '' : value.districtName,
              subdistrictCode: changed ? '' : value.subdistrictCode,
              subdistrictName: changed ? '' : value.subdistrictName,
              village: changed ? '' : value.village,
              pinCode: changed ? '' : value.pinCode,
            });
          }}
        />

        <DistrictSelector
          id="farm-district-selector"
          label={labels.districtLabel}
          placeholder={labels.districtPlaceholder}
          stateCode={value.stateCode}
          valueCode={value.districtCode}
          required
          onChange={(dist) => {
            if (!dist) {
              onChange({
                ...value,
                districtCode: '',
                districtName: '',
                subdistrictCode: '',
                subdistrictName: '',
              });
              return;
            }
            const changed = dist.code !== value.districtCode;
            onChange({
              ...value,
              districtCode: dist.code,
              districtName: dist.name,
              subdistrictCode: changed ? '' : value.subdistrictCode,
              subdistrictName: changed ? '' : value.subdistrictName,
            });
          }}
        />
      </div>

      {/* Step 4: Block / Subdistrict (optional, lazy-loaded) */}
      {showSubdistrict && (
        <SubdistrictSelector
          id="farm-subdistrict-selector"
          label={labels.subdistrictLabel}
          placeholder={labels.subdistrictPlaceholder}
          districtCode={value.districtCode}
          valueCode={value.subdistrictCode}
          onChange={(sd) => {
            onChange({
              ...value,
              subdistrictCode: sd?.code || '',
              subdistrictName: sd?.name || '',
            });
          }}
        />
      )}

      {/* Step 5: Village & PIN Code (optional) */}
      {showVillageAndPin && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="farm-village"
              className="block text-sm font-semibold text-[#D6F7E8] mb-1.5"
            >
              {labels.villageLabel}
            </label>
            <input
              id="farm-village"
              type="text"
              value={value.village || ''}
              onChange={(e) => onChange({ ...value, village: e.target.value })}
              placeholder={labels.villagePlaceholder}
              className="w-full min-h-[2.875rem] rounded-xl me-input px-3.5 py-2.5 text-base"
            />
          </div>

          <div>
            <label
              htmlFor="farm-pincode"
              className="block text-sm font-semibold text-[#D6F7E8] mb-1.5"
            >
              {labels.pinCodeLabel}
            </label>
            <input
              id="farm-pincode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={value.pinCode || ''}
              onChange={(e) =>
                onChange({ ...value, pinCode: e.target.value.replace(/[^0-9]/g, '').slice(0, 6) })
              }
              placeholder={labels.pinCodePlaceholder}
              className="w-full min-h-[2.875rem] rounded-xl me-input px-3.5 py-2.5 text-base font-mono tabular-nums"
            />
          </div>
        </div>
      )}
    </div>
  );
};
