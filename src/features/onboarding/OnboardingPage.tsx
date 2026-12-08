import React, { useMemo, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { LanguageSelector } from '../../components/LanguageSelector';
import { DashboardCard, PrimaryButton, SecondaryButton } from '../../components/ui';
import { mapFriendlyError, useToast } from '../../context/ToastContext';
import { useI18n } from '../../hooks/useI18n';
import { LocationSelector } from '../location/LocationSelector';
import {
  findDistrictByNameOrAlias,
  findStateByNameOrAlias,
  getDistrictByCode,
  getDistrictsCodeMap,
  getStateByCode,
  getStatesCodeMap,
} from '../location/locationService';
import { validateLocationSelection } from '../location/locationValidation';
import { apiClient } from '../../services/apiClient';
import { SUPPORTED_CROPS } from '../../utils/locations';
import type { Farm, Farmer, Language, LocationSelection } from '../../types';

interface OnboardingPageProps {
  farmer: Farmer;
  farm: Farm | null;
  isEditing?: boolean;
  onSaved: (farmer: Farmer, farm: Farm) => void;
  onCancel?: () => void;
}

function buildInitialLocation(farmer: Farmer): LocationSelection {
  const resolvedState =
    getStateByCode(farmer.stateCode || '') ||
    findStateByNameOrAlias(farmer.stateName || farmer.state || '');
  const resolvedDistrict =
    getDistrictByCode(farmer.districtCode || '') ||
    (resolvedState
      ? findDistrictByNameOrAlias(farmer.districtName || farmer.district || '', resolvedState.code)
      : findDistrictByNameOrAlias(farmer.districtName || farmer.district || ''));

  return {
    country: farmer.country || 'India',
    stateCode: resolvedState?.code || '',
    stateName: resolvedState?.name || '',
    districtCode: resolvedDistrict?.code || '',
    districtName: resolvedDistrict?.name || '',
    subdistrictCode: farmer.subdistrictCode || '',
    subdistrictName: farmer.subdistrictName || '',
    village: farmer.village || '',
    pinCode: farmer.pinCode || '',
  };
}

export const OnboardingPage: React.FC<OnboardingPageProps> = ({
  farmer,
  farm,
  isEditing = false,
  onSaved,
  onCancel,
}) => {
  const { t, language, setLanguage } = useI18n();
  const toast = useToast();

  const initialLocation = useMemo(() => buildInitialLocation(farmer), [farmer]);

  const [name, setName] = useState(farmer.name || '');
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(
    farmer.preferredLanguage || language
  );
  const [location, setLocation] = useState<LocationSelection>(initialLocation);
  const [cropName, setCropName] = useState(farm?.cropName || 'Tomato');
  const [landSize, setLandSize] = useState(farm ? String(farm.landSize) : '2.0');
  const [sowingDate, setSowingDate] = useState(farm?.sowingDate || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);
    setSuccessMsg(null);

    const parsedAcres = Number(landSize);
    if (!name.trim() || !cropName.trim() || !Number.isFinite(parsedAcres) || parsedAcres <= 0) {
      setError(t.onboarding.validationError);
      toast.error('Please complete the required fields.');
      return;
    }

    const locationCheck = validateLocationSelection(
      location,
      getStatesCodeMap(),
      getDistrictsCodeMap()
    );
    if (!locationCheck.valid) {
      const msg = locationCheck.error || 'Please complete the required fields.';
      setError(msg);
      toast.error(msg);
      return;
    }

    const locationChanged =
      location.stateCode !== initialLocation.stateCode ||
      location.districtCode !== initialLocation.districtCode ||
      (location.village || '') !== (initialLocation.village || '');

    setSaving(true);
    try {
      const result = await apiClient.updateProfile({
        name: name.trim(),
        preferredLanguage,
        country: location.country || 'India',
        stateCode: location.stateCode,
        stateName: location.stateName,
        districtCode: location.districtCode,
        districtName: location.districtName,
        subdistrictCode: location.subdistrictCode || undefined,
        subdistrictName: location.subdistrictName || undefined,
        village: location.village?.trim() || undefined,
        district: location.districtName,
        state: location.stateName,
        pinCode: location.pinCode?.trim() || undefined,
        cropName: cropName.trim(),
        landSize: parsedAcres,
        sowingDate: sowingDate || undefined,
      });
      setLanguage(preferredLanguage);
      setSuccessMsg(t.onboarding.savedSuccess);
      toast.success(
        locationChanged
          ? 'Farm location updated successfully.'
          : 'Your farm profile has been updated.'
      );
      onSaved(result.farmer, result.farm);
    } catch (err) {
      const friendly = mapFriendlyError(
        err,
        'Unable to connect. Please check your internet connection.'
      );
      setError(friendly);
      toast.error(friendly);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      <DashboardCard>
        <h1 className="font-display font-bold text-[#D6F7E8] me-title-h1">
          {isEditing ? t.onboarding.editTitle : t.onboarding.title}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#A6D2C1]">{t.onboarding.subtitle}</p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-[#F87171]/40 bg-[#EF4444]/15 px-4 py-3 text-sm font-medium text-[#FECACA]"
          >
            {error}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="mt-5 flex items-center gap-2 rounded-xl border border-[#5EBE97]/40 bg-[#5EBE97]/15 px-4 py-3 text-sm font-medium text-[#D6F7E8]"
          >
            <Check className="w-4 h-4 shrink-0 text-[#5EBE97]" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-6" noValidate>
          {/* Farmer Identity & Language */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="min-w-0">
              <label
                htmlFor="farm-farmer-name"
                className="block text-sm font-semibold text-[#D6F7E8] mb-1.5"
              >
                {t.onboarding.nameLabel}
              </label>
              <input
                id="farm-farmer-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[2.875rem] rounded-xl me-input px-3.5 py-2.5 text-base"
              />
            </div>

            <div className="min-w-0">
              <span className="block text-sm font-semibold text-[#D6F7E8] mb-1.5">
                {t.onboarding.languageLabel}
              </span>
              <LanguageSelector
                onChange={(lang) => {
                  setPreferredLanguage(lang);
                }}
              />
            </div>
          </div>

          {/* Crop Selection */}
          <div className="pt-5 border-t border-[#5EBE97]/16">
            <label htmlFor="farm-crop" className="block text-sm font-semibold text-[#D6F7E8] mb-2.5">
              {t.onboarding.cropLabel}
            </label>
            <div className="flex flex-wrap gap-2 mb-3">
              {SUPPORTED_CROPS.map((crop) => {
                const selected = cropName.toLowerCase() === crop.toLowerCase();
                return (
                  <button
                    key={crop}
                    type="button"
                    onClick={() => setCropName(crop)}
                    aria-pressed={selected}
                    className={`min-h-[2.75rem] px-[0.95em] py-[0.45em] rounded-xl text-sm font-medium border transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-[#2E7D5B] text-[#FFFFFF] border-[#5EBE97]/60'
                        : 'bg-[#0E3B2E] text-[#A6D2C1] border-[#5EBE97]/20 hover:border-[#5EBE97]/55 hover:text-[#D6F7E8]'
                    }`}
                  >
                    {crop}
                  </button>
                );
              })}
            </div>
            <input
              id="farm-crop"
              type="text"
              required
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              placeholder={t.onboarding.cropCustomPlaceholder}
              className="w-full min-h-[2.875rem] rounded-xl me-input px-3.5 py-2.5 text-base"
            />
          </div>

          {/* Official India-Wide Cascading Location Selector */}
          <div className="pt-5 border-t border-[#5EBE97]/16">
            <LocationSelector
              value={location}
              onChange={setLocation}
              labels={{
                countryLabel: t.onboarding.countryLabel,
                stateLabel: t.onboarding.stateLabel,
                statePlaceholder: t.onboarding.statePlaceholder,
                districtLabel: t.onboarding.districtLabel,
                districtPlaceholder: t.onboarding.districtPlaceholder,
                subdistrictLabel: t.onboarding.subdistrictLabel,
                subdistrictPlaceholder: t.onboarding.subdistrictPlaceholder,
                villageLabel: t.onboarding.villageLabel,
                villagePlaceholder: t.onboarding.villagePlaceholder,
                pinCodeLabel: t.onboarding.pinCodeLabel,
                pinCodePlaceholder: t.onboarding.pinCodePlaceholder,
              }}
            />
          </div>

          {/* Land Size & Sowing Date */}
          <div className="pt-5 border-t border-[#5EBE97]/16 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="min-w-0">
              <label
                htmlFor="farm-landsize"
                className="block text-sm font-semibold text-[#D6F7E8] mb-1.5"
              >
                {t.onboarding.landSizeLabel}
              </label>
              <input
                id="farm-landsize"
                type="number"
                step="0.25"
                min="0.1"
                max="500"
                required
                value={landSize}
                onChange={(e) => setLandSize(e.target.value)}
                className="w-full min-h-[2.875rem] rounded-xl me-input px-3.5 py-2.5 text-base font-mono tabular-nums"
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="farm-sowing-date"
                className="block text-sm font-semibold text-[#D6F7E8] mb-1.5"
              >
                {t.onboarding.sowingDateLabel}
              </label>
              <input
                id="farm-sowing-date"
                type="date"
                value={sowingDate}
                onChange={(e) => setSowingDate(e.target.value)}
                className="w-full min-h-[2.875rem] rounded-xl me-input px-3.5 py-2.5 text-base"
              />
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <PrimaryButton type="submit" size="lg" disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{t.onboarding.saveButton}</span>
            </PrimaryButton>
            {onCancel && (
              <SecondaryButton size="lg" onClick={onCancel}>
                {t.onboarding.cancelButton}
              </SecondaryButton>
            )}
          </div>
        </form>
      </DashboardCard>
    </div>
  );
};
