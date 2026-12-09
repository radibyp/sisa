import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import { CategoryBadge } from '@/components/rows';
import { Icon } from '@/components/icons';
import {
  AppText,
  Button,
  Chip,
  ConfirmSheet,
  IconButton,
  Screen,
  Sheet,
} from '@/components/ui';
import { copy } from '@/copy/id';
import { useStore } from '@/store/useStore';
import { CATEGORY_COLORS } from '@/db/defaults';
import { fonts, radius, space, useTheme } from '@/theme';
import type { Category, CategoryKind } from '@/db/types';

export default function CategoriesScreen() {
  const theme = useTheme();
  const snapshot = useStore((state) => state.snapshot);
  const addCategory = useStore((state) => state.addCategory);
  const updateCategory = useStore((state) => state.updateCategory);
  const deleteCategory = useStore((state) => state.deleteCategory);
  const showToast = useStore((state) => state.showToast);

  const [editing, setEditing] = useState<Category | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(CATEGORY_COLORS[0]);
  const [kind, setKind] = useState<CategoryKind>('expense');
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  const grouped = useMemo(
    () => ({
      expense: snapshot.categories.filter((category) => category.kind === 'expense' && category.archived === 0),
      income: snapshot.categories.filter((category) => category.kind === 'income' && category.archived === 0),
    }),
    [snapshot.categories],
  );

  const open = (category?: Category) => {
    setEditing(category ?? null);
    setName(category?.name ?? '');
    setColor(category?.color ?? CATEGORY_COLORS[0]);
    setKind(category?.kind ?? 'expense');
    setError(null);
    setSheetOpen(true);
  };

  const save = async () => {
    if (!name.trim()) {
      setError(copy.settings.categoryName);
      return;
    }
    const ok = editing
      ? await updateCategory(editing.id, { name, color, kind })
      : await addCategory({ name, color, kind });
    if (ok) {
      showToast({ message: copy.toast.categorySaved });
      setSheetOpen(false);
    } else {
      setError(copy.errors.saveBody);
    }
  };

  const renderList = (categories: Category[]) =>
    categories.map((category) => (
      <View
        key={category.id}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: 10,
          paddingHorizontal: 12,
          gap: 12,
        }}
      >
        <CategoryBadge category={category} size={32} />
        <AppText variant="heading" style={{ flex: 1, fontSize: 15 }} numberOfLines={1}>
          {category.name}
        </AppText>
        <IconButton icon="pencil" onPress={() => open(category)} label={`Ubah ${category.name}`} size={38} />
        <IconButton icon="trash" onPress={() => setDeleting(category)} label={`Hapus ${category.name}`} size={38} />
      </View>
    ));

  return (
    <Screen>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: space.sm,
          paddingVertical: space.xs,
        }}
      >
        <IconButton icon="chevron-left" onPress={() => router.back()} label={copy.common.back} />
        <AppText variant="heading">{copy.settings.categories}</AppText>
        <IconButton icon="plus" onPress={() => open()} label={copy.settings.newCategory} />
      </View>

      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }} showsVerticalScrollIndicator={false}>
        <View>
          <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 6 }}>
            {copy.tx.expense}
          </AppText>
          <View style={{ backgroundColor: theme.surface, borderRadius: radius.card, borderWidth: 1, borderColor: theme.border }}>
            {renderList(grouped.expense)}
          </View>
        </View>
        <View>
          <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 6 }}>
            {copy.tx.income}
          </AppText>
          <View style={{ backgroundColor: theme.surface, borderRadius: radius.card, borderWidth: 1, borderColor: theme.border }}>
            {renderList(grouped.income)}
          </View>
        </View>
        <AppText variant="caption" color={theme.textMuted}>
          Kategori yang sudah dipakai transaksi akan diarsipkan, bukan dihapus.
        </AppText>
      </ScrollView>

      <Sheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? copy.settings.editCategory : copy.settings.newCategory}
        scroll={false}
      >
        <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 6 }}>
          {copy.settings.categoryName}
        </AppText>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Misal: Kopi"
          placeholderTextColor={theme.textMuted}
          accessibilityLabel={copy.settings.categoryName}
          style={{
            minHeight: 48,
            borderRadius: radius.control,
            borderWidth: 1,
            borderColor: error ? theme.danger : theme.border,
            backgroundColor: theme.surface,
            paddingHorizontal: space.md,
            color: theme.text,
            fontFamily: fonts.medium,
            fontSize: 15,
            marginBottom: 8,
          }}
        />
        {error ? (
          <AppText variant="caption" color={theme.danger}>
            {error}
          </AppText>
        ) : null}

        {!editing ? (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: space.md }}>
            <Chip label={copy.tx.expense} selected={kind === 'expense'} onPress={() => setKind('expense')} />
            <Chip label={copy.tx.income} selected={kind === 'income'} onPress={() => setKind('income')} />
          </View>
        ) : null}

        <AppText variant="label" color={theme.textMuted} style={{ marginTop: space.lg, marginBottom: 8 }}>
          Warna
        </AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {CATEGORY_COLORS.map((option) => (
            <Pressable
              key={option}
              onPress={() => setColor(option)}
              accessibilityRole="button"
              accessibilityLabel={`Warna ${option}`}
              accessibilityState={{ selected: color === option }}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: option,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {color === option ? <Icon name="check" size={18} color="#FFFFFF" /> : null}
            </Pressable>
          ))}
        </View>

        <Button label={copy.common.save} onPress={save} style={{ marginTop: space.xl }} />
      </Sheet>

      <ConfirmSheet
        visible={deleting !== null}
        title={`Hapus ${deleting?.name ?? ''}?`}
        body="Transaksi lama tetap ada, tapi kategori ini tidak muncul lagi saat mencatat."
        confirmLabel={copy.common.delete}
        destructive
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          const target = deleting;
          setDeleting(null);
          if (!target) return;
          void deleteCategory(target.id);
        }}
      />
    </Screen>
  );
}
