import React from 'react';
import {
  NIGERIA_STATES,
  formatAreaLabel,
  getLocationsForState,
} from '../data/nigeria';
import { Field, Select, TextInput } from './ui/Primitives';

interface LocationSelectorFieldsProps {
  idPrefix: string;
  selectedState: string;
  selectedCity: string;
  selectedArea: string;
  customArea: string;
  isCustomArea: boolean;
  onChange: (next: {
    state: string;
    city: string;
    area: string;
    customArea: string;
    isCustomArea: boolean;
    areaLabel: string;
    lat?: number;
    lng?: number;
  }) => void;
}

export const LocationSelectorFields: React.FC<LocationSelectorFieldsProps> = ({
  idPrefix,
  selectedState,
  selectedCity,
  selectedArea,
  customArea,
  isCustomArea,
  onChange,
}) => {
  const cities = getLocationsForState(selectedState);
  const currentCityObj = cities.find((c) => c.name === selectedCity) ?? cities[0];
  const cityAreas = currentCityObj?.areas ?? [];

  const handleStateSelect = (nextState: string) => {
    const nextCities = getLocationsForState(nextState);
    const firstCity = nextCities[0];
    const firstArea = firstCity?.areas[0] || firstCity?.name || '';
    onChange({
      state: nextState,
      city: firstCity?.name || '',
      area: firstArea,
      customArea: '',
      isCustomArea: false,
      areaLabel: formatAreaLabel(firstArea, firstCity?.name || '', nextState),
      lat: firstCity?.lat,
      lng: firstCity?.lng,
    });
  };

  const handleCitySelect = (nextCity: string) => {
    const cityObj = cities.find((c) => c.name === nextCity) ?? cities[0];
    const firstArea = cityObj?.areas[0] || nextCity;
    onChange({
      state: selectedState,
      city: nextCity,
      area: firstArea,
      customArea: '',
      isCustomArea: false,
      areaLabel: formatAreaLabel(firstArea, nextCity, selectedState),
      lat: cityObj?.lat,
      lng: cityObj?.lng,
    });
  };

  const handleAreaSelect = (value: string) => {
    if (value === '__custom__') {
      onChange({
        state: selectedState,
        city: selectedCity,
        area: '',
        customArea,
        isCustomArea: true,
        areaLabel: formatAreaLabel(customArea || selectedCity, selectedCity, selectedState),
      });
    } else {
      onChange({
        state: selectedState,
        city: selectedCity,
        area: value,
        customArea: '',
        isCustomArea: false,
        areaLabel: formatAreaLabel(value, selectedCity, selectedState),
      });
    }
  };

  const handleCustomAreaChange = (val: string) => {
    onChange({
      state: selectedState,
      city: selectedCity,
      area: '',
      customArea: val,
      isCustomArea: true,
      areaLabel: formatAreaLabel(val.trim() || selectedCity, selectedCity, selectedState),
    });
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="State" htmlFor={`${idPrefix}-state`} required>
          <Select
            id={`${idPrefix}-state`}
            value={selectedState}
            onChange={(e) => handleStateSelect(e.target.value)}
          >
            {NIGERIA_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="City / town" htmlFor={`${idPrefix}-city`} required>
          <Select
            id={`${idPrefix}-city`}
            value={selectedCity}
            onChange={(e) => handleCitySelect(e.target.value)}
          >
            {cities.map((c) => (
              <option key={`${c.state}-${c.name}`} value={c.name}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Location / area in city" htmlFor={`${idPrefix}-area`} required>
        <Select
          id={`${idPrefix}-area`}
          value={isCustomArea ? '__custom__' : selectedArea}
          onChange={(e) => handleAreaSelect(e.target.value)}
        >
          {cityAreas.map((areaItem) => (
            <option key={areaItem} value={areaItem}>
              {areaItem}
            </option>
          ))}
          <option value="__custom__">Other area / street in {selectedCity}...</option>
        </Select>
      </Field>

      {isCustomArea && (
        <Field
          label={`Enter area / street in ${selectedCity}`}
          htmlFor={`${idPrefix}-custom-area`}
          required
        >
          <TextInput
            id={`${idPrefix}-custom-area`}
            value={customArea}
            onChange={(e) => handleCustomAreaChange(e.target.value)}
            placeholder={`e.g. Specific street or estate in ${selectedCity}`}
            required
          />
        </Field>
      )}
    </div>
  );
};
