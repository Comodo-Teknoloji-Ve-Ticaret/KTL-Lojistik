import AcUnit from '@mui/icons-material/AcUnit'
import Anchor from '@mui/icons-material/Anchor'
import Assignment from '@mui/icons-material/Assignment'
import Business from '@mui/icons-material/Business'
import DirectionsBoat from '@mui/icons-material/DirectionsBoat'
import EmojiEvents from '@mui/icons-material/EmojiEvents'
import Factory from '@mui/icons-material/Factory'
import Flight from '@mui/icons-material/Flight'
import GpsFixed from '@mui/icons-material/GpsFixed'
import Handshake from '@mui/icons-material/Handshake'
import Hub from '@mui/icons-material/Hub'
import LocalGroceryStore from '@mui/icons-material/LocalGroceryStore'
import LocalPharmacy from '@mui/icons-material/LocalPharmacy'
import TwoWheeler from '@mui/icons-material/TwoWheeler'
import AirportShuttle from '@mui/icons-material/AirportShuttle'
import Inventory from '@mui/icons-material/Inventory'
import Inventory2 from '@mui/icons-material/Inventory2'
import LocalShipping from '@mui/icons-material/LocalShipping'
import Map from '@mui/icons-material/Map'
import Public from '@mui/icons-material/Public'
import PrecisionManufacturing from '@mui/icons-material/PrecisionManufacturing'
import RequestQuote from '@mui/icons-material/RequestQuote'
import Route from '@mui/icons-material/Route'
import Schedule from '@mui/icons-material/Schedule'
import Security from '@mui/icons-material/Security'
import Speed from '@mui/icons-material/Speed'
import SupportAgent from '@mui/icons-material/SupportAgent'
import TaskAlt from '@mui/icons-material/TaskAlt'
import Train from '@mui/icons-material/Train'
import Tune from '@mui/icons-material/Tune'
import VerifiedUser from '@mui/icons-material/VerifiedUser'
import Warehouse from '@mui/icons-material/Warehouse'
import type { SvgIconProps } from '@mui/material'
import type { ComponentType } from 'react'

/** Panelden seçilebilen simgeler (ad → bileşen). Sunucu yalnız adı saklar. */
export const ICONS: Record<string, { label: string; C: ComponentType<SvgIconProps> }> = {
  LocalShipping: { label: 'Tır / Kamyon', C: LocalShipping },
  Public: { label: 'Dünya / Ağ', C: Public },
  Inventory2: { label: 'Koli / Parsiyel', C: Inventory2 },
  TwoWheeler: { label: 'Moto kurye', C: TwoWheeler },
  AirportShuttle: { label: 'Panelvan / Kamyonet', C: AirportShuttle },
  LocalGroceryStore: { label: 'Market', C: LocalGroceryStore },
  LocalPharmacy: { label: 'İlaç / Eczane', C: LocalPharmacy },
  Inventory: { label: 'Stok', C: Inventory },
  Warehouse: { label: 'Depo', C: Warehouse },
  PrecisionManufacturing: { label: 'Makine / Proje', C: PrecisionManufacturing },
  Factory: { label: 'Fabrika', C: Factory },
  Hub: { label: 'Ağ / Danışmanlık', C: Hub },
  Flight: { label: 'Hava yolu', C: Flight },
  DirectionsBoat: { label: 'Deniz yolu', C: DirectionsBoat },
  Anchor: { label: 'Liman', C: Anchor },
  Train: { label: 'Demir yolu', C: Train },
  AcUnit: { label: 'Soğuk zincir', C: AcUnit },
  Route: { label: 'Rota', C: Route },
  Map: { label: 'Harita', C: Map },
  GpsFixed: { label: 'Takip', C: GpsFixed },
  Schedule: { label: 'Zaman', C: Schedule },
  Speed: { label: 'Hız', C: Speed },
  VerifiedUser: { label: 'Güvence', C: VerifiedUser },
  Security: { label: 'Güvenlik', C: Security },
  SupportAgent: { label: 'Destek', C: SupportAgent },
  RequestQuote: { label: 'Teklif / Fiyat', C: RequestQuote },
  Assignment: { label: 'Evrak', C: Assignment },
  Handshake: { label: 'Ortaklık', C: Handshake },
  Tune: { label: 'Esneklik', C: Tune },
  TaskAlt: { label: 'Tamamlandı', C: TaskAlt },
  EmojiEvents: { label: 'Başarı', C: EmojiEvents },
  Business: { label: 'Kurumsal', C: Business },
}

export function Icon({ name, ...props }: { name?: string | null } & Omit<SvgIconProps, 'name'>) {
  const C = ICONS[name ?? '']?.C ?? LocalShipping
  return <C {...props} />
}
