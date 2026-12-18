import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useUser } from '@/hooks/useUserStore';
import { getPlacement } from '@/services/api/device';
import { getCountries } from '@/services/api/countries';
import { getPoses } from '@/services/api/equipment';
import { getOrganization } from '@/services/api/organization';
import {
  clearSavedFilters,
  normalizeFilterValue,
  planFilterRestore,
  readSavedFilter,
  writeSavedFilter,
  type PersistedFilterKey,
} from '@/utils/filterStorage';
import { formatIdsParam } from '@/utils/searchParamsUtils';

type FilterValues = Partial<Record<PersistedFilterKey, string>>;

type ValidationResult = {
  drop: Set<PersistedFilterKey>;
  replace: FilterValues;
};

const toIds = (value: string | undefined): number[] =>
  value ? value.split(',').map(Number) : [];

/**
 * Checks restored values against the backend. Anything that does not exist
 * (or does not fit the parent filter / organization) is dropped; multi
 * values are pruned to the valid part.
 */
const validateRestored = async (
  pending: FilterValues,
  organizationId: number | undefined,
  urlParams: URLSearchParams
): Promise<ValidationResult> => {
  const drop = new Set<PersistedFilterKey>();
  const replace: FilterValues = {};
  const current = (key: PersistedFilterKey) =>
    drop.has(key)
      ? undefined
      : normalizeFilterValue(
          key,
          replace[key] ?? pending[key] ?? urlParams.get(key)
        );

  if (pending.countryId) {
    const countries = await getCountries();
    if (!countries.some(c => String(c.id) === pending.countryId)) {
      drop.add('countryId');
    }
  }

  if (pending.city) {
    const cities = await getPlacement();
    if (!cities.some(c => String(c.id) === pending.city)) {
      drop.add('city');
    }
  }

  if (pending.cityIds) {
    if (drop.has('countryId')) {
      drop.add('cityIds');
    } else {
      const countryParam = current('countryId');
      const countryId = countryParam ? Number(countryParam) : undefined;
      const cities = await getPlacement(
        countryId != null ? { countryId } : undefined
      );
      const known = new Set(cities.map(c => c.id));
      const valid = toIds(pending.cityIds).filter(id => known.has(id));
      if (!valid.length) {
        drop.add('cityIds');
      } else if (valid.length !== toIds(pending.cityIds).length) {
        replace.cityIds = formatIdsParam(valid);
      }
    }
  }

  if (pending.organizationId) {
    const organizations = await getOrganization({ placementId: undefined });
    if (!organizations.some(o => String(o.id) === pending.organizationId)) {
      drop.add('organizationId');
    }
  }

  if (pending.posId) {
    const placementId = current('city');
    if (drop.has('city')) {
      drop.add('posId');
    } else if (organizationId) {
      const poses = await getPoses({
        placementId: placementId ? Number(placementId) : undefined,
        organizationId,
        posIds: [Number(pending.posId)],
      });
      if (!poses.some(p => String(p.id) === pending.posId)) {
        drop.add('posId');
      }
    }
  }

  if (pending.posIds) {
    if (drop.has('cityIds')) {
      drop.add('posIds');
    } else if (organizationId) {
      const ids = toIds(pending.posIds);
      const cityIds = toIds(current('cityIds'));
      const poses = await getPoses({
        placementIds: cityIds.length ? cityIds : undefined,
        organizationId,
        posIds: ids,
        size: ids.length,
      });
      const known = new Set(poses.map(p => p.id));
      const valid = ids.filter(id => known.has(id));
      if (!valid.length) {
        drop.add('posIds');
      } else if (valid.length !== ids.length) {
        replace.posIds = formatIdsParam(valid);
      }
    }
  }

  return { drop, replace };
};

/**
 * Puts remembered geography filters into the URL once, when the page mounts
 * (URL values win), then silently removes restored values that no longer
 * exist. Mount it in something that is always rendered (not inside a lazily
 * rendered collapse panel). `restoredAny` is true when, at mount, at least one
 * of the page's remembered filters is active (restored from storage or
 * already in the URL, e.g. after a reload), so the page can open its filter
 * panel.
 */
export const useRestoreFilters = (
  keys: readonly PersistedFilterKey[]
): { restored: boolean; restoredAny: boolean } => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { organizationId } = useUser();
  const [restored, setRestored] = useState(false);
  const [restoredAny, setRestoredAny] = useState(false);

  const latestParams = useRef(searchParams);
  latestParams.current = searchParams;
  const setSearchParamsRef = useRef(setSearchParams);
  setSearchParamsRef.current = setSearchParams;
  const keysRef = useRef(keys);
  const pendingRef = useRef<FilterValues>({});
  const restoreStarted = useRef(false);
  const validated = useRef(false);

  useEffect(() => {
    if (restoreStarted.current) return;
    restoreStarted.current = true;

    // filters already in the URL (page reload, shared link) count too: the
    // restored values were written there earlier, so a reload finds nothing
    // left to restore but the filters are still active
    const hasUrlFilters = keysRef.current.some(key =>
      Boolean(latestParams.current.get(key))
    );
    const plan = planFilterRestore(keysRef.current, latestParams.current);
    const entries = Object.entries(plan);

    if (entries.length) {
      pendingRef.current = plan;
      setSearchParams(
        prev => {
          const next = new URLSearchParams(prev);
          entries.forEach(([key, value]) => {
            if (!next.get(key)) next.set(key, value);
          });
          return next;
        },
        { replace: true }
      );
    }
    setRestoredAny(entries.length > 0 || hasUrlFilters);
    setRestored(true);
  }, [setSearchParams]);

  useEffect(() => {
    if (!restored || validated.current) return;

    const pending = pendingRef.current;
    const pendingKeys = Object.keys(pending);
    if (!pendingKeys.length) {
      validated.current = true;
      return;
    }

    const needsOrganization = pendingKeys.some(
      key => key === 'posId' || key === 'posIds'
    );
    if (needsOrganization && !organizationId) return;

    validated.current = true;

    void validateRestored(pending, organizationId, latestParams.current)
      .then(({ drop, replace }) => {
        if (!drop.size && !Object.keys(replace).length) return;

        // runs after an await: use the latest setter and the live URL, not
        // the snapshot captured when the request started
        setSearchParamsRef.current(
          () => {
            const next = new URLSearchParams(window.location.search);
            drop.forEach(key => {
              // leave it alone if the user already changed the value
              if (next.get(key) === pending[key]) next.delete(key);
            });
            Object.entries(replace).forEach(([key, value]) => {
              if (next.get(key) === pending[key as PersistedFilterKey]) {
                next.set(key, value);
              }
            });
            return next;
          },
          { replace: true }
        );

        clearSavedFilters(
          [...drop].filter(key => readSavedFilter(key) === pending[key])
        );
        Object.entries(replace).forEach(([key, value]) => {
          const typedKey = key as PersistedFilterKey;
          if (readSavedFilter(typedKey) === pending[typedKey]) {
            writeSavedFilter(typedKey, normalizeFilterValue(typedKey, value));
          }
        });
      })
      .catch(() => {
        // network problem: keep restored values, nothing to clean up
      });
  }, [restored, organizationId, setSearchParams]);

  return { restored, restoredAny };
};
