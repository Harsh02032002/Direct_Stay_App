import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { Plus } from 'lucide-react-native';
import { colors, radius } from '../../theme/theme';
import { PmsStateSnapshot } from '../../types/pms';
import { ModuleTabs, SubTabItem } from '../../shared/components/ModuleTabs';
import { KpiRail, SectionCard, EmptyState } from '../../shared/components/StateViews';
import { RecordCard } from '../../shared/components/RecordCard';
import { FormInput, ChipSelect } from '../../shared/components/FormInput';
import { formatCurrency, formatDateShort, getTodayIso, safeNum } from '../../shared/utils/formatters';
import { useSyncPatchMutation } from '../../data/mutations/usePmsMutations';

interface InventoryModuleScreenProps {
  hotelId: string;
  state: PmsStateSnapshot;
  activeSubTab: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onSubTabChange: (tab: string) => void;
}

export function InventoryModuleScreen({
  hotelId,
  state,
  activeSubTab,
  isRefreshing,
  onRefresh,
  onSubTabChange,
}: InventoryModuleScreenProps) {
  const today = getTodayIso();
  const [prodName, setProdName] = useState('');
  const [prodCat, setProdCat] = useState('Housekeeping');
  const [prodUnit, setProdUnit] = useState('pcs');
  const [prodStock, setProdStock] = useState('');
  const [prodMin, setProdMin] = useState('10');
  const [prodPrice, setProdPrice] = useState('');

  const [poSupplier, setPoSupplier] = useState('');
  const [poItem, setPoItem] = useState('');
  const [poQty, setPoQty] = useState('');
  const [poAmt, setPoAmt] = useState('');

  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supCat, setSupCat] = useState('Groceries');

  const syncMut = useSyncPatchMutation(hotelId);

  const lowStock = useMemo(
    () => state.inventoryProducts.filter((p) => safeNum(p.currentStock) <= safeNum(p.minStockLevel)),
    [state.inventoryProducts]
  );

  const totalValuation = useMemo(
    () => state.inventoryProducts.reduce((s, p) => s + safeNum(p.currentStock) * safeNum(p.unitPrice), 0),
    [state.inventoryProducts]
  );

  const tabs: SubTabItem[] = useMemo(
    () => [
      { id: 'products', label: 'Products & Stock', count: state.inventoryProducts.length },
      { id: 'low-stock', label: 'Reorder Alerts', count: lowStock.length },
      { id: 'purchases', label: 'Purchase Orders', count: state.inventoryPurchases.length },
      { id: 'suppliers', label: 'Suppliers', count: state.vendors.length },
      { id: 'valuation', label: 'Valuation' },
    ],
    [state.inventoryProducts.length, lowStock.length, state.inventoryPurchases.length, state.vendors.length]
  );

  const currentTab = tabs.some((t) => t.id === activeSubTab) ? activeSubTab : 'products';

  const adjustStock = async (prodId: string, delta: number) => {
    await syncMut.mutateAsync((raw) => ({
      inventoryProducts: (raw.inventoryProducts || []).map((p: any) =>
        p.id === prodId ? { ...p, currentStock: Math.max(0, safeNum(p.currentStock) + delta) } : p
      ),
    }));
  };

  return (
    <View style={styles.container}>
      <ModuleTabs
        moduleTitle="Inventory & Store"
        tabs={tabs}
        activeTabId={currentTab}
        onSelectTab={onSubTabChange}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
      >
        <KpiRail
          items={[
            { label: 'Total SKUs', value: String(state.inventoryProducts.length), tone: 'info' },
            { label: 'Low Stock', value: String(lowStock.length), tone: lowStock.length > 0 ? 'danger' : 'success' },
            { label: 'Valuation', value: formatCurrency(totalValuation), tone: 'gold' },
            { label: 'Suppliers', value: String(state.vendors.length), tone: 'default' },
          ]}
        />

        {currentTab === 'products' ? (
          <>
            <SectionCard title="Add Store Item">
              <FormInput label="Product Name" value={prodName} onChangeText={setProdName} placeholder="1L Water Bottle, Bath Towel..." />
              <ChipSelect label="Category" options={['Housekeeping', 'Kitchen', 'Beverages', 'Amenities', 'Maintenance']} value={prodCat} onChange={setProdCat} />
              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <FormInput label="Opening Stock" value={prodStock} onChangeText={setProdStock} keyboardType="numeric" />
                </View>
                <View style={{ flex: 1 }}>
                  <FormInput label="Min Reorder Lvl" value={prodMin} onChangeText={setProdMin} keyboardType="numeric" />
                </View>
              </View>
              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <FormInput label="Unit" value={prodUnit} onChangeText={setProdUnit} placeholder="pcs/kg/ltr" />
                </View>
                <View style={{ flex: 1 }}>
                  <FormInput label="Unit Price (₹)" value={prodPrice} onChangeText={setProdPrice} keyboardType="numeric" />
                </View>
              </View>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={async () => {
                  if (!prodName.trim()) return;
                  await syncMut.mutateAsync((raw) => ({
                    inventoryProducts: [
                      {
                        id: `INV-${Date.now()}`,
                        hotelId,
                        name: prodName.trim(),
                        category: prodCat,
                        unit: prodUnit.trim() || 'pcs',
                        currentStock: safeNum(prodStock),
                        minStockLevel: safeNum(prodMin, 10),
                        unitPrice: safeNum(prodPrice),
                      },
                      ...(Array.isArray(raw.inventoryProducts) ? raw.inventoryProducts : []),
                    ],
                  }));
                  setProdName('');
                  setProdStock('');
                  setProdPrice('');
                  Alert.alert('Saved', 'Product added to store inventory.');
                }}
              >
                <Plus size={15} color={colors.espresso} />
                <Text style={styles.primaryBtnTxt}>Add Product</Text>
              </TouchableOpacity>
            </SectionCard>
            {state.inventoryProducts.map((p) => (
              <RecordCard
                key={p.id}
                title={p.name}
                subtitle={`${p.category} • Min ${p.minStockLevel} ${p.unit} • ${formatCurrency(p.unitPrice)}/${p.unit}`}
                amount={`${p.currentStock} ${p.unit}`}
                status={safeNum(p.currentStock) <= safeNum(p.minStockLevel) ? 'Low Stock' : 'In Stock'}
                actions={[
                  { label: '+10 Stock IN', variant: 'primary', onPress: () => adjustStock(p.id, 10) },
                  { label: '-1 Stock OUT', variant: 'outline', onPress: () => adjustStock(p.id, -1) },
                ]}
              />
            ))}
          </>
        ) : null}

        {currentTab === 'low-stock' ? (
          lowStock.length === 0 ? (
            <EmptyState title="All Stock Healthy" subtitle="No items below reorder level." />
          ) : (
            lowStock.map((p) => (
              <RecordCard
                key={p.id}
                title={p.name}
                subtitle={`Current: ${p.currentStock} ${p.unit} • Reorder Level: ${p.minStockLevel}`}
                status="Low Stock"
                actions={[{ label: '+20 Restock', variant: 'primary', onPress: () => adjustStock(p.id, 20) }]}
              />
            ))
          )
        ) : null}

        {currentTab === 'purchases' ? (
          <>
            <SectionCard title="Create Purchase Order">
              <FormInput label="Supplier Name" value={poSupplier} onChangeText={setPoSupplier} />
              <FormInput label="Item / Particulars" value={poItem} onChangeText={setPoItem} />
              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <FormInput label="Qty" value={poQty} onChangeText={setPoQty} keyboardType="numeric" />
                </View>
                <View style={{ flex: 1 }}>
                  <FormInput label="Total Amount (₹)" value={poAmt} onChangeText={setPoAmt} keyboardType="numeric" />
                </View>
              </View>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={async () => {
                  if (!poSupplier.trim() || !poItem.trim()) return;
                  await syncMut.mutateAsync((raw) => ({
                    inventoryPurchases: [
                      {
                        id: `PO-${Date.now()}`,
                        hotelId,
                        supplierName: poSupplier.trim(),
                        itemName: poItem.trim(),
                        quantity: safeNum(poQty, 1),
                        totalAmount: safeNum(poAmt),
                        date: today,
                        status: 'Received',
                      },
                      ...(Array.isArray(raw.inventoryPurchases) ? raw.inventoryPurchases : []),
                    ],
                  }));
                  setPoSupplier('');
                  setPoItem('');
                  setPoQty('');
                  setPoAmt('');
                }}
              >
                <Text style={styles.primaryBtnTxt}>Record Purchase Order</Text>
              </TouchableOpacity>
            </SectionCard>
            {state.inventoryPurchases.map((po) => (
              <RecordCard
                key={po.id}
                title={`${po.itemName} (×${po.quantity})`}
                subtitle={`${po.supplierName} • ${formatDateShort(po.date)}`}
                amount={formatCurrency(po.totalAmount)}
                status={po.status || 'Received'}
              />
            ))}
          </>
        ) : null}

        {currentTab === 'suppliers' ? (
          <>
            <SectionCard title="Add Supplier / Vendor">
              <FormInput label="Supplier Name" value={supName} onChangeText={setSupName} />
              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <FormInput label="Phone" value={supPhone} onChangeText={setSupPhone} keyboardType="phone-pad" />
                </View>
                <View style={{ flex: 1 }}>
                  <FormInput label="Category" value={supCat} onChangeText={setSupCat} />
                </View>
              </View>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={async () => {
                  if (!supName.trim()) return;
                  await syncMut.mutateAsync((raw) => ({
                    vendors: [
                      {
                        id: `VND-${Date.now()}`,
                        hotelId,
                        name: supName.trim(),
                        phone: supPhone.trim(),
                        category: supCat.trim(),
                        pendingBalance: 0,
                      },
                      ...(Array.isArray(raw.vendors) ? raw.vendors : []),
                    ],
                  }));
                  setSupName('');
                  setSupPhone('');
                }}
              >
                <Text style={styles.primaryBtnTxt}>Save Supplier</Text>
              </TouchableOpacity>
            </SectionCard>
            {state.vendors.map((v) => (
              <RecordCard
                key={v.id}
                title={v.name}
                subtitle={`${v.category || 'Vendor'} • ${v.phone || '—'}`}
                amount={formatCurrency(v.pendingBalance)}
                status="Active"
              />
            ))}
          </>
        ) : null}

        {currentTab === 'valuation' ? (
          <SectionCard title="Stock Valuation Breakdown">
            {state.inventoryProducts.map((p) => (
              <RecordCard
                key={p.id}
                title={p.name}
                subtitle={`${p.currentStock} ${p.unit} × ${formatCurrency(p.unitPrice)}`}
                amount={formatCurrency(safeNum(p.currentStock) * safeNum(p.unitPrice))}
              />
            ))}
          </SectionCard>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 14, paddingBottom: 32 },
  twoCol: { flexDirection: 'row', gap: 10 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.gold,
    marginTop: 4,
  },
  primaryBtnTxt: { fontSize: 13.5, fontWeight: '800', color: colors.espresso },
});
