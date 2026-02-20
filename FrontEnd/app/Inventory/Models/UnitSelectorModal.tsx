import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ActivityIndicator, FlatList } from 'react-native';
// Remove external dependencies that might cause crashes
// import { Button as RNEButton, Icon } from 'react-native-elements';
import inventoryService, { Unit } from '../../../services/inventoryService';

interface UnitSelectorModalProps {
    visible: boolean;
    onClose: () => void;
    onSelect: (primary: string, secondary: string) => void;
    initialPrimary?: string;
    initialSecondary?: string;
}

const UnitSelectorModal: React.FC<UnitSelectorModalProps> = ({
    visible,
    onClose,
    onSelect,
    initialPrimary,
    initialSecondary
}) => {
    const [units, setUnits] = useState<Unit[]>([]);
    const [primaryUnit, setPrimaryUnit] = useState(initialPrimary || '');
    const [secondaryUnit, setSecondaryUnit] = useState(initialSecondary || '');
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState<'primary' | 'secondary'>('primary');

    useEffect(() => {
        if (visible) {
            loadUnits();
            setPrimaryUnit(initialPrimary || '');
            setSecondaryUnit(initialSecondary || '');
            setActiveTab('primary'); // Reset to primary tab on open
        }
    }, [visible, initialPrimary, initialSecondary]);

    const loadUnits = async () => {
        try {
            setLoading(true);
            const res = await inventoryService.getUnits();
            // Ensure res is an array to prevent mapping errors
            setUnits(Array.isArray(res) ? res : []);
        } catch (e) {
            console.error('Failed to load units', e);
            setUnits([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = () => {
        onSelect(primaryUnit, secondaryUnit);
        onClose();
    };

    const handleSelectUnit = (unitName: string) => {
        if (activeTab === 'primary') {
            setPrimaryUnit(unitName);
        } else {
            setSecondaryUnit(unitName);
        }
    };

    const renderUnitItem = ({ item }: { item: Unit }) => {
        // Safe access to unit name properties
        const unitName = (item as any)?.name || (item as any)?.unitName || '';

        if (!unitName) return null;

        const isSelected = activeTab === 'primary'
            ? primaryUnit === unitName
            : secondaryUnit === unitName;

        return (
            <TouchableOpacity
                style={[styles.unitItem, isSelected && styles.selectedUnitItem]}
                onPress={() => handleSelectUnit(unitName)}
            >
                <Text style={[styles.unitText, isSelected && styles.selectedUnitText]}>
                    {unitName}
                </Text>
                {isSelected && (
                    <Text style={{ color: '#c6040a', fontWeight: 'bold' }}>✓</Text>
                )}
            </TouchableOpacity>
        );
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContainer}>
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>Select Unit</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Text style={styles.closeButtonText}>✕</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Tabs */}
                    <View style={styles.tabContainer}>
                        <TouchableOpacity
                            style={[styles.tab, activeTab === 'primary' && styles.activeTab]}
                            onPress={() => setActiveTab('primary')}
                        >
                            <Text style={[styles.tabText, activeTab === 'primary' && styles.activeTabText]}>
                                Primary Unit
                            </Text>
                            <Text style={styles.selectedPreview}>{primaryUnit || 'None'}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.tab, activeTab === 'secondary' && styles.activeTab]}
                            onPress={() => setActiveTab('secondary')}
                        >
                            <Text style={[styles.tabText, activeTab === 'secondary' && styles.activeTabText]}>
                                Secondary Unit
                            </Text>
                            <Text style={styles.selectedPreview}>{secondaryUnit || 'None'}</Text>
                        </TouchableOpacity>
                    </View>

                    {loading ? (
                        <ActivityIndicator size="large" color="#c6040a" style={{ margin: 20 }} />
                    ) : (
                        <FlatList
                            data={units}
                            renderItem={renderUnitItem}
                            keyExtractor={(item, index) => String((item as any).id || index)}
                            contentContainerStyle={styles.listContent}
                            ItemSeparatorComponent={() => <View style={styles.separator} />}
                        />
                    )}

                    <View style={styles.footer}>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.cancelButton]}
                            onPress={onClose}
                        >
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.actionButton, styles.saveButton]}
                            onPress={handleSave}
                        >
                            <Text style={styles.saveButtonText}>Done</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        height: '70%',
        display: 'flex',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#E0E0E0',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1a1a1a',
    },
    closeButton: {
        padding: 5,
    },
    closeButtonText: {
        fontSize: 20,
        color: '#666',
        fontWeight: 'bold',
    },
    tabContainer: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#E0E0E0',
    },
    tab: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
    },
    activeTab: {
        borderBottomColor: '#c6040a',
        backgroundColor: '#fff5f5',
    },
    tabText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#666',
    },
    activeTabText: {
        color: '#c6040a',
    },
    selectedPreview: {
        fontSize: 12,
        color: '#999',
        marginTop: 2,
    },
    listContent: {
        padding: 16,
    },
    unitItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderRadius: 8,
    },
    selectedUnitItem: {
        backgroundColor: '#fff5f5',
    },
    unitText: {
        fontSize: 16,
        color: '#333',
    },
    selectedUnitText: {
        color: '#c6040a',
        fontWeight: '600',
    },
    separator: {
        height: 1,
        backgroundColor: '#f0f0f0',
    },
    footer: {
        flexDirection: 'row',
        padding: 16,
        borderTopWidth: 1,
        borderTopColor: '#E0E0E0',
        gap: 12,
    },
    actionButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButton: {
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#c6040a',
    },
    cancelButtonText: {
        color: '#c6040a',
        fontWeight: '600',
        fontSize: 16,
    },
    saveButton: {
        backgroundColor: '#c6040a',
    },
    saveButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 16,
    },
});

export default UnitSelectorModal;
