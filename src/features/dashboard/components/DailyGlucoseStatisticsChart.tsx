import { ScrollView, Text, View } from 'react-native';
import { formatNumber } from '@/shared/format';
import { colors } from '@/shared/theme';
import type { DailyGlucoseStatistics } from '../services/dashboard-model';

const series = [
  { key: 'minimum', label: 'Mínimo', color: colors.primary },
  { key: 'median', label: 'Mediana', color: colors.warning },
  { key: 'maximum', label: 'Máximo', color: colors.error },
] as const;

function chartValue(value: number): string {
  return value >= 10_000
    ? value.toExponential(1).replace('.', ',').replace('e+', 'e')
    : formatNumber(value);
}

/** Gráfico diário em mg/dL; valores e datas são fornecidos pelo modelo agregado. */
export function DailyGlucoseStatisticsChart({ data }: { data: DailyGlucoseStatistics[] }) {
  const ceiling = Math.ceil(Math.max(200, ...data.map((day) => day.maximum)) / 50) * 50;
  const height = 128;
  return <View style={{ gap: 10, padding: 16, backgroundColor: colors.white, borderRadius: 12 }}>
    <Text style={{ fontSize: 17, fontWeight: '600', color: colors.text }}>Estatísticas diárias de glicemia</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {series.map((item) => <View key={item.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: item.color }} />
        <Text style={{ fontSize: 12, color: colors.textSecondary }}>{item.label}</Text>
      </View>)}
      <Text style={{ fontSize: 12, color: colors.textSecondary }}>mg/dL</Text>
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={data.length > 2}>
      <View style={{ flexDirection: 'row' }}>
        {data.map((day) => <View key={day.date} style={{ width: 82, alignItems: 'center' }}
          accessible accessibilityLabel={`${day.label}: mínimo ${formatNumber(day.minimum)}, mediana ${formatNumber(day.median)}, máximo ${formatNumber(day.maximum)} mg/dL`}>
          <View style={{ height, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 3,
            borderBottomWidth: 1, borderBottomColor: colors.slate300 }}>
            {series.map((item) => {
              const value = day[item.key];
              return <View key={item.key} style={{ width: 24, alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                <Text numberOfLines={1} style={{ position: 'absolute', bottom: height * value / ceiling + 2,
                  width: 24, textAlign: 'center', fontSize: 9, color: item.color }}>{chartValue(value)}</Text>
                <View style={{ width: 12, height: Math.max(3, height * value / ceiling), backgroundColor: item.color,
                  borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
              </View>;
            })}
          </View>
          <Text style={{ marginTop: 4, fontSize: 10, color: colors.textSecondary }}>{day.label}</Text>
        </View>)}
      </View>
    </ScrollView>
    {data.length > 2 ? <Text style={{ fontSize: 12, color: colors.textSecondary }}>Deslize para ver todos os dias.</Text> : null}
  </View>;
}
