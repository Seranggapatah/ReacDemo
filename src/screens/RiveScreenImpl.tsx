import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  Alignment,
  DataBindMode,
  Fit,
  RiveView,
  useRive,
  useRiveBoolean,
  useRiveFile,
  useRiveNumber,
  useRiveString,
  useRiveTrigger,
  useViewModelInstance,
} from '@rive-app/react-native';

/** >1 memperbesar / zoom tampilan Rive di dalam stage (stage pakai overflow hidden). */
const RIVE_VIEW_SCALE = 1.18;

/** Nama artboard di Rive Editor (Hierarchy, ikon artboard) — harus sama persis, termasuk huruf besar/kecil. */
const ARTBOARD_NAME = 'Main2';

const STATE_MACHINE_NAME = 'State Machine 1';

const NUMBER_INPUT_VM_PATH = 'InputValueTreeHere';
const TREE_NUMBER_VM_PATH = 'tree';

const TEXT_DIRECTION_VM_PATH = 'textDirection';
const TEXT_SIZE_VM_PATH = 'textSize';
const TEXT_INPUT_VM_PATH = 'textInput';

/** Trigger ViewModel — path harus sama persis dengan Rive Editor (huruf besar/kecil). */
const EXTRA_VM_TRIGGERS: { path: string; label: string }[] = [
  { path: 'idle', label: 'idle' },
  { path: 'idle2', label: 'idle2' },
  { path: 'sleep', label: 'sleep' },
  { path: 'fishingIn', label: 'fishingin' },
  { path: 'fishingOut', label: 'fishingOut' },
  { path: 'playIdleWeaving', label: 'playIdleWeaving' },
  { path: 'playWatering', label: 'playWatering' },
  { path: 'playSowingSeeds', label: 'playSowingSeeds' },
  { path: 'playCelebration', label: 'playCelebration' },
];

type VmTriggerButtonProps = {
  path: string;
  label: string;
  disabled: boolean;
  viewModelInstance: Parameters<typeof useRiveTrigger>[1];
};

function VmTriggerButton({ path, label, disabled, viewModelInstance }: VmTriggerButtonProps): React.ReactElement {
  const { trigger } = useRiveTrigger(path, viewModelInstance);
  return (
    <Pressable
      onPress={trigger}
      disabled={disabled}
      style={({ pressed }) => [
        styles.triggerChip,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
      ]}
    >
      <Text style={styles.triggerChipLabel} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Log Metro + panel di layar. `false` untuk build rilis. */
const SHOW_VM_DEBUG = __DEV__;

export default function RiveScreenImpl(): React.ReactElement {
  const { riveFile } = useRiveFile(require('../../assets/rive/chartreegrowupdate18.riv'));
  const { setHybridRef, riveViewRef } = useRive();
  const { instance: viewModelInstance } = useViewModelInstance(riveViewRef);

  const { value: riveNumberValue, error: numberVmError } = useRiveNumber(
    NUMBER_INPUT_VM_PATH,
    viewModelInstance
  );

  const { value: treeVmValue, error: treeVmError } = useRiveNumber(TREE_NUMBER_VM_PATH, viewModelInstance);

  const { value: textDirectionVm, error: textDirectionError } = useRiveBoolean(
    TEXT_DIRECTION_VM_PATH,
    viewModelInstance
  );
  const { value: textSizeVm, error: textSizeError } = useRiveNumber(TEXT_SIZE_VM_PATH, viewModelInstance);
  const { value: textInputVm, error: textInputError } = useRiveString(TEXT_INPUT_VM_PATH, viewModelInstance);

  const [smNumberDebug, setSmNumberDebug] = useState<{
    input?: number;
    tree?: number;
    error?: string;
  }>({});
  const [viewModelNamesInFile, setViewModelNamesInFile] = useState<string[]>([]);

  const { trigger: firePlayIdleTalk } = useRiveTrigger('playIdleTalk', viewModelInstance);
  const { trigger: fireStopIdleTalk } = useRiveTrigger('stopIdleTalk', viewModelInstance);

  const [numberDraft, setNumberDraft] = useState('');
  /** True saat user sedang mengedit field — cegah sync dari Rive menimpa ketikan / tombol OK. */
  const numberDraftDirtyRef = useRef(false);

  const [treeDraft, setTreeDraft] = useState('');
  const treeDraftDirtyRef = useRef(false);

  const [textSizeDraft, setTextSizeDraft] = useState('');
  const textSizeDraftDirtyRef = useRef(false);

  const [textInputDraft, setTextInputDraft] = useState('');
  const textInputDraftDirtyRef = useRef(false);

  useEffect(() => {
    if (numberDraftDirtyRef.current) return;
    if (riveNumberValue === undefined || riveNumberValue === null) return;
    setNumberDraft(String(riveNumberValue));
  }, [riveNumberValue]);

  useEffect(() => {
    if (treeDraftDirtyRef.current) return;
    if (treeVmValue === undefined || treeVmValue === null) return;
    setTreeDraft(String(treeVmValue));
  }, [treeVmValue]);

  useEffect(() => {
    if (textSizeDraftDirtyRef.current) return;
    if (textSizeVm === undefined || textSizeVm === null) return;
    setTextSizeDraft(String(textSizeVm));
  }, [textSizeVm]);

  /** Lepas blokir sync textSize setelah nilai VM menyamai draft (OK sempat kirim sebelum hook update). */
  useEffect(() => {
    if (textSizeVm === undefined || textSizeVm === null) return;
    if (!textSizeDraftDirtyRef.current) return;
    const raw = textSizeDraft.trim().replace(',', '.');
    if (raw === '') return;
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed === textSizeVm) {
      textSizeDraftDirtyRef.current = false;
    }
  }, [textSizeVm, textSizeDraft]);

  useEffect(() => {
    if (textInputDraftDirtyRef.current) return;
    if (textInputVm === undefined || textInputVm === null) return;
    setTextInputDraft(String(textInputVm));
  }, [textInputVm]);

  useEffect(() => {
    if (viewModelInstance == null) {
      numberDraftDirtyRef.current = false;
      treeDraftDirtyRef.current = false;
      textSizeDraftDirtyRef.current = false;
      textInputDraftDirtyRef.current = false;
    }
  }, [viewModelInstance]);

  useEffect(() => {
    if (!riveFile || !SHOW_VM_DEBUG) return;
    const listNames = riveFile.getViewModelNamesAsync;
    if (typeof listNames !== 'function') {
      if (__DEV__) {
        console.warn('[Rive file] getViewModelNamesAsync tidak tersedia pada instance ini — lewati debug nama VM.');
      }
      return;
    }
    let cancelled = false;
    listNames
      .call(riveFile)
      .then((names) => {
        if (cancelled) return;
        const list = names ?? [];
        setViewModelNamesInFile(list);
        console.log('[Rive file] ViewModel names in .riv:', list);
      })
      .catch((e) => {
        console.warn('[Rive file] getViewModelNamesAsync failed', e);
      });
    return () => {
      cancelled = true;
    };
  }, [riveFile, SHOW_VM_DEBUG]);

  useEffect(() => {
    if (!SHOW_VM_DEBUG) return;
    console.log('[Rive VM]', {
      InputValueTreeHere: riveNumberValue,
      InputValueTreeHere_error: numberVmError?.message ?? null,
      tree: treeVmValue,
      tree_error: treeVmError?.message ?? null,
      textDirection: textDirectionVm,
      textDirection_error: textDirectionError?.message ?? null,
      textSize: textSizeVm,
      textSize_error: textSizeError?.message ?? null,
      textInput: textInputVm,
      textInput_error: textInputError?.message ?? null,
      vmReady: viewModelInstance != null,
      instanceName: viewModelInstance?.instanceName ?? null,
    });
  }, [
    SHOW_VM_DEBUG,
    riveNumberValue,
    numberVmError,
    treeVmValue,
    treeVmError,
    textDirectionVm,
    textDirectionError,
    textSizeVm,
    textSizeError,
    textInputVm,
    textInputError,
    viewModelInstance,
  ]);

  useEffect(() => {
    if (!SHOW_VM_DEBUG || !riveViewRef) return;
    const id = setInterval(() => {
      try {
        setSmNumberDebug({
          input: riveViewRef.getNumberInputValue(NUMBER_INPUT_VM_PATH),
          tree: riveViewRef.getNumberInputValue(TREE_NUMBER_VM_PATH),
          error: undefined,
        });
      } catch (e) {
        setSmNumberDebug({
          error: e instanceof Error ? e.message : String(e),
        });
      }
    }, 1000);
    return () => clearInterval(id);
  }, [SHOW_VM_DEBUG, riveViewRef]);

  const commitNumberToRive = useCallback(() => {
    const normalized = numberDraft.trim().replace(',', '.');
    if (normalized === '') return;
    const n = Number(normalized);
    if (!Number.isFinite(n)) return;

    // useRiveNumber / useRiveProperty menulis lewat `property.value = …` — di runtime Nitro
    // penulisan ke ViewModel number sering harus lewat `property.set(n)` + playIfNeeded().
    let applied = false;
    if (viewModelInstance) {
      const prop = viewModelInstance.numberProperty(NUMBER_INPUT_VM_PATH);
      if (prop) {
        if (typeof prop.set === 'function') {
          prop.set(n);
        } else {
          prop.value = n;
        }
        applied = true;
      }
    }

    if (!applied && riveViewRef) {
      riveViewRef.setNumberInputValue(NUMBER_INPUT_VM_PATH, n);
    }

    riveViewRef?.playIfNeeded();

    numberDraftDirtyRef.current = false;
    setNumberDraft(String(n));
  }, [numberDraft, viewModelInstance, riveViewRef]);

  const commitTreeToRive = useCallback(() => {
    const normalized = treeDraft.trim().replace(',', '.');
    if (normalized === '') return;
    const n = Number(normalized);
    if (!Number.isFinite(n)) return;

    let applied = false;
    if (viewModelInstance) {
      const prop = viewModelInstance.numberProperty(TREE_NUMBER_VM_PATH);
      if (prop) {
        if (typeof prop.set === 'function') {
          prop.set(n);
        } else {
          prop.value = n;
        }
        applied = true;
      }
    }

    if (!applied && riveViewRef) {
      riveViewRef.setNumberInputValue(TREE_NUMBER_VM_PATH, n);
    }

    riveViewRef?.playIfNeeded();

    treeDraftDirtyRef.current = false;
    setTreeDraft(String(n));
  }, [treeDraft, viewModelInstance, riveViewRef]);

  const commitTextSizeToRive = useCallback(() => {
    const normalized = textSizeDraft.trim().replace(',', '.');
    if (normalized === '') return;
    const n = Number(normalized);
    if (!Number.isFinite(n)) return;

    if (viewModelInstance) {
      const prop = viewModelInstance.numberProperty(TEXT_SIZE_VM_PATH);
      if (prop) {
        if (typeof prop.set === 'function') {
          prop.set(n);
        } else {
          prop.value = n;
        }
      }
    }
    if (riveViewRef) {
      try {
        riveViewRef.setNumberInputValue(TEXT_SIZE_VM_PATH, n);
      } catch {
        /* boleh gagal jika textSize hanya properti VM, bukan input state machine */
      }
    }
    riveViewRef?.playIfNeeded();
    textSizeDraftDirtyRef.current = true;
    setTextSizeDraft(String(n));
  }, [textSizeDraft, viewModelInstance, riveViewRef]);

  const commitTextInputToRive = useCallback(() => {
    const s = textInputDraft;
    if (viewModelInstance) {
      const prop = viewModelInstance.stringProperty(TEXT_INPUT_VM_PATH);
      if (prop) {
        if (typeof prop.set === 'function') {
          prop.set(s);
        } else {
          prop.value = s;
        }
      }
    }
    riveViewRef?.playIfNeeded();
    textInputDraftDirtyRef.current = false;
    setTextInputDraft(s);
  }, [textInputDraft, viewModelInstance, riveViewRef]);

  const onTextDirectionChange = useCallback(
    (next: boolean) => {
      if (!viewModelInstance) return;
      const prop = viewModelInstance.booleanProperty(TEXT_DIRECTION_VM_PATH);
      if (prop) {
        if (typeof prop.set === 'function') {
          prop.set(next);
        } else {
          prop.value = next;
        }
      }
      riveViewRef?.playIfNeeded();
    },
    [viewModelInstance, riveViewRef]
  );

  const vmReady = viewModelInstance != null;

  const fmt = (v: unknown) => (v === undefined ? 'undefined' : v === null ? 'null' : String(v));

  const { width: winW, height: winH } = useWindowDimensions();
  const riveStageHeight = Math.round(Math.min(winH * 0.6, Math.max(winW * 0.95, 300)));

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0B1220" />
      <View style={styles.pageColumn}>
        <View style={[styles.riveStage, { height: riveStageHeight }]}>
          {riveFile ? (
            <RiveView
              hybridRef={setHybridRef}
              file={riveFile}
              artboardName={ARTBOARD_NAME}
              stateMachineName={STATE_MACHINE_NAME}
              autoPlay
              dataBind={DataBindMode.Auto}
              {...({ enableAutoBind: true } as Record<string, unknown>)}
              fit={Fit.Cover}
              alignment={Alignment.Center}
              style={[styles.rive, { transform: [{ scale: RIVE_VIEW_SCALE }] }]}
            />
          ) : (
            <View style={styles.rive} />
          )}
        </View>

        <ScrollView
          style={styles.controlsScroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
        <View style={styles.numberRow}>
          <Text style={styles.numberLabel}>{NUMBER_INPUT_VM_PATH}</Text>
          {numberVmError ? (
            <Text style={styles.numberError}>
              ViewModel: {numberVmError.message} — coba cek nama properti / tipe (number) di Rive.
            </Text>
          ) : null}
          <View style={styles.numberInputRow}>
            <TextInput
              value={numberDraft}
              onChangeText={(t) => {
                numberDraftDirtyRef.current = true;
                setNumberDraft(t);
              }}
              onSubmitEditing={commitNumberToRive}
              editable={vmReady}
              keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'decimal-pad'}
              returnKeyType="done"
              blurOnSubmit
              placeholder="0"
              placeholderTextColor="#64748b"
              style={styles.numberInput}
            />
            <Pressable
              onPress={commitNumberToRive}
              disabled={!vmReady}
              style={({ pressed }) => [
                styles.okButton,
                !vmReady && styles.buttonDisabled,
                pressed && vmReady && styles.buttonPressed,
              ]}
            >
              <Text style={styles.okButtonLabel}>OK</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.numberRow}>
          <Text style={styles.numberLabel}>{TREE_NUMBER_VM_PATH}</Text>
          {treeVmError ? (
            <Text style={styles.numberError}>
              ViewModel: {treeVmError.message} — coba cek nama properti / tipe (number) di Rive.
            </Text>
          ) : null}
          <View style={styles.numberInputRow}>
            <TextInput
              value={treeDraft}
              onChangeText={(t) => {
                treeDraftDirtyRef.current = true;
                setTreeDraft(t);
              }}
              onSubmitEditing={commitTreeToRive}
              editable={vmReady}
              keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'decimal-pad'}
              returnKeyType="done"
              blurOnSubmit
              placeholder="0"
              placeholderTextColor="#64748b"
              style={styles.numberInput}
            />
            <Pressable
              onPress={commitTreeToRive}
              disabled={!vmReady}
              style={({ pressed }) => [
                styles.okButton,
                !vmReady && styles.buttonDisabled,
                pressed && vmReady && styles.buttonPressed,
              ]}
            >
              <Text style={styles.okButtonLabel}>OK</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.numberRow}>
          <Text style={styles.numberLabel}>{TEXT_DIRECTION_VM_PATH}</Text>
          {textDirectionError ? (
            <Text style={styles.numberError}>VM: {textDirectionError.message}</Text>
          ) : null}
          <View style={styles.switchRow}>
            <Text style={styles.switchCaption}>RTL / arah teks</Text>
            <Switch
              value={textDirectionVm === true}
              onValueChange={onTextDirectionChange}
              disabled={!vmReady}
              trackColor={{ false: '#334155', true: '#1d4ed8' }}
              thumbColor={textDirectionVm === true ? '#f8fafc' : '#94a3b8'}
              ios_backgroundColor="#334155"
            />
          </View>
        </View>

        <View style={styles.numberRow}>
          <Text style={styles.numberLabel}>{TEXT_SIZE_VM_PATH}</Text>
          {textSizeError ? (
            <Text style={styles.numberError}>VM: {textSizeError.message}</Text>
          ) : null}
          <View style={styles.numberInputRow}>
            <TextInput
              value={textSizeDraft}
              onChangeText={(t) => {
                textSizeDraftDirtyRef.current = true;
                setTextSizeDraft(t);
              }}
              onSubmitEditing={commitTextSizeToRive}
              editable={vmReady}
              keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'decimal-pad'}
              returnKeyType="done"
              blurOnSubmit
              placeholder="16"
              placeholderTextColor="#64748b"
              style={styles.numberInput}
            />
            <Pressable
              onPress={commitTextSizeToRive}
              disabled={!vmReady}
              style={({ pressed }) => [
                styles.okButton,
                !vmReady && styles.buttonDisabled,
                pressed && vmReady && styles.buttonPressed,
              ]}
            >
              <Text style={styles.okButtonLabel}>OK</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.numberRow}>
          <Text style={styles.numberLabel}>{TEXT_INPUT_VM_PATH}</Text>
          {textInputError ? (
            <Text style={styles.numberError}>VM: {textInputError.message}</Text>
          ) : null}
          <TextInput
            value={textInputDraft}
            onChangeText={(t) => {
              textInputDraftDirtyRef.current = true;
              setTextInputDraft(t);
            }}
            onSubmitEditing={commitTextInputToRive}
            editable={vmReady}
            multiline
            returnKeyType="default"
            blurOnSubmit
            placeholder="Teks…"
            placeholderTextColor="#64748b"
            style={styles.textInputMultiline}
          />
          <Pressable
            onPress={commitTextInputToRive}
            disabled={!vmReady}
            style={({ pressed }) => [
              styles.okButtonWide,
              !vmReady && styles.buttonDisabled,
              pressed && vmReady && styles.buttonPressed,
            ]}
          >
            <Text style={styles.okButtonLabel}>OK teks</Text>
          </Pressable>
        </View>

        <View style={styles.buttonsRow}>
          <Pressable
            onPress={firePlayIdleTalk}
            disabled={!vmReady}
            style={({ pressed }) => [
              styles.button,
              styles.buttonPlay,
              !vmReady && styles.buttonDisabled,
              pressed && vmReady && styles.buttonPressed,
            ]}
          >
            <Text style={styles.buttonLabel}>playIdleTalk</Text>
          </Pressable>
          <Pressable
            onPress={fireStopIdleTalk}
            disabled={!vmReady}
            style={({ pressed }) => [
              styles.button,
              styles.buttonStop,
              !vmReady && styles.buttonDisabled,
              pressed && vmReady && styles.buttonPressed,
            ]}
          >
            <Text style={styles.buttonLabel}>stopIdleTalk</Text>
          </Pressable>
        </View>

        <View style={styles.triggersSection}>
          <Text style={styles.triggersSectionTitle}>Trigger lainnya</Text>
          <View style={styles.triggersGrid}>
            {EXTRA_VM_TRIGGERS.map((t) => (
              <VmTriggerButton
                key={t.path}
                path={t.path}
                label={t.label}
                disabled={!vmReady}
                viewModelInstance={viewModelInstance}
              />
            ))}
          </View>
        </View>

        {SHOW_VM_DEBUG ? (
          <View style={styles.debugPanel}>
            <Text style={styles.debugTitle}>Debug (VM hook + SM number)</Text>
            <Text style={styles.debugLine}>
              VM instance: {vmReady ? viewModelInstance?.instanceName ?? '(no name)' : '—'}
            </Text>
            <Text style={styles.debugLine}>
              InputValueTreeHere (useRiveNumber): {fmt(riveNumberValue)}
              {numberVmError ? ` | ERR: ${numberVmError.message}` : ''}
            </Text>
            <Text style={styles.debugLine}>
              tree (useRiveNumber): {fmt(treeVmValue)}
              {treeVmError ? ` | ERR: ${treeVmError.message}` : ''}
            </Text>
            <Text style={styles.debugLine}>
              textDirection: {fmt(textDirectionVm)}
              {textDirectionError ? ` | ERR: ${textDirectionError.message}` : ''}
            </Text>
            <Text style={styles.debugLine}>
              textSize: {fmt(textSizeVm)}
              {textSizeError ? ` | ERR: ${textSizeError.message}` : ''}
            </Text>
            <Text style={styles.debugLine}>
              textInput: {fmt(textInputVm)}
              {textInputError ? ` | ERR: ${textInputError.message}` : ''}
            </Text>
            <Text style={styles.debugLine}>
              SM getNumberInputValue(InputValueTreeHere):{' '}
              {smNumberDebug.error ? `ERR ${smNumberDebug.error}` : fmt(smNumberDebug.input)}
            </Text>
            <Text style={styles.debugLine}>
              SM getNumberInputValue(tree):{' '}
              {smNumberDebug.error ? `—` : fmt(smNumberDebug.tree)}
            </Text>
            <Text style={styles.debugLine}>
              ViewModels di file:{' '}
              {viewModelNamesInFile.length ? viewModelNamesInFile.join(', ') : '— (async…)'}
            </Text>
            <Text style={styles.debugHint}>
              Daftar lengkap trigger VM tidak diekspos oleh @rive-app/react-native (harus tahu nama lalu
              triggerProperty). Cek Rive Editor, atau jalankan di Mac: npm run rive:strings --
              assets/rive/Tree22.riv
            </Text>
            <Text style={styles.debugHint}>
              Log Metro: `[Rive VM]` + `[Rive file]`. SM number tiap 1 detik.
            </Text>
          </View>
        ) : null}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B1220',
  },
  pageColumn: {
    flex: 1,
  },
  riveStage: {
    width: '100%',
    alignSelf: 'stretch',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.25)',
    backgroundColor: '#111827',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOpacity: 0.2,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
      },
      android: {
        elevation: 6,
      },
      default: {},
    }),
  },
  controlsScroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 14,
    backgroundColor: '#0B1220',
  },
  rive: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  numberRow: {
    width: '100%',
    alignSelf: 'stretch',
    gap: 8,
  },
  numberLabel: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
  },
  numberError: {
    color: '#fca5a5',
    fontSize: 12,
    lineHeight: 18,
  },
  numberInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  numberInput: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.35)',
    borderRadius: 12,
    color: '#f8fafc',
    fontSize: 18,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 14 : 10,
  },
  okButton: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
  },
  okButtonLabel: {
    color: '#f8fafc',
    fontSize: 15,
    fontWeight: '700',
  },
  okButtonWide: {
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#2563eb',
    alignItems: 'center',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  switchCaption: {
    color: '#cbd5e1',
    fontSize: 15,
    flex: 1,
    paddingRight: 12,
  },
  textInputMultiline: {
    minHeight: 88,
    textAlignVertical: 'top',
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.35)',
    borderRadius: 12,
    color: '#f8fafc',
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 12 : 10,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    alignSelf: 'stretch',
  },
  triggersSection: {
    width: '100%',
    alignSelf: 'stretch',
    gap: 10,
  },
  triggersSectionTitle: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
  },
  triggersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  triggerChip: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#1e3a5f',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.35)',
    minWidth: '30%',
    maxWidth: '48%',
    flexGrow: 1,
    flexBasis: '30%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerChipLabel: {
    color: '#e2e8f0',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPlay: {
    backgroundColor: '#15803d',
  },
  buttonStop: {
    backgroundColor: '#475569',
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonLabel: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '600',
  },
  debugPanel: {
    width: '100%',
    alignSelf: 'stretch',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.35)',
    backgroundColor: '#0f172a',
    padding: 12,
    gap: 6,
  },
  debugTitle: {
    color: '#e2e8f0',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  debugLine: {
    color: '#94a3b8',
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    lineHeight: 16,
  },
  debugHint: {
    color: '#64748b',
    fontSize: 10,
    marginTop: 6,
    lineHeight: 14,
  },
});
