import { Region } from '@carcheck/shared';
import { VehicleProvider } from './types';
import { UsNhtsaProvider } from './usNhtsaProvider';
import { UkDvsaProvider } from './ukDvsaProvider';

const providers: Record<Region, VehicleProvider> = {
  US: new UsNhtsaProvider(),
  UK: new UkDvsaProvider(),
};

export function getVehicleProvider(region: Region): VehicleProvider {
  return providers[region];
}
