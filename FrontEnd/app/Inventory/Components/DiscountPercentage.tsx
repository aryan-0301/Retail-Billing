// components/DiscountPercentage.tsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput } from 'react-native';
import { Menu } from 'react-native-paper';
import { Icon } from 'react-native-elements';

interface DiscountPercentageProps {
  discountValue: string; // current discount value
  onChangeDiscount: (value: string) => void; // setter for value
  discountType: 'AMOUNT' | 'PERCENTAGE'; // current type
  onChangeDiscountType: (type: 'AMOUNT' | 'PERCENTAGE') => void; // setter for type
}

const DiscountPercentage: React.FC<DiscountPercentageProps> = ({
  discountValue,
  onChangeDiscount,
  discountType,
  onChangeDiscountType,
}) => {
  const [menuVisible, setMenuVisible] = useState(false);
  const [closeKey, setCloseKey] = useState(0);

  const options: Array<'AMOUNT' | 'PERCENTAGE'> = ['AMOUNT', 'PERCENTAGE'];

  const openMenu = () => setMenuVisible(true);

  const closeMenu = () => {
    setMenuVisible(false);
    setCloseKey((k) => k + 1);
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        value={discountValue}
        onChangeText={onChangeDiscount}
        placeholder="Discount"
        placeholderTextColor="#666"
        keyboardType="numeric"
      />

      <Menu
        key={`discount-menu-${closeKey}`}
        visible={menuVisible}
        onDismiss={closeMenu}
        anchor={
          <TouchableOpacity
            style={styles.dropdown}
            onPress={openMenu}
            activeOpacity={0.7}
          >
            <Text style={styles.dropdownText}>{discountType}</Text>
            <Icon name="keyboard-arrow-down" size={22} color="#555" />
          </TouchableOpacity>
        }
      >
        {options.map((option) => (
          <Menu.Item
            key={option}
            title={option}
            onPress={() => {
              onChangeDiscountType(option);
              closeMenu();
            }}
          />
        ))}
      </Menu>
    </View>
  );
};

export default DiscountPercentage;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    height: 50,
    alignItems: 'center',
    paddingHorizontal: 10,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#000',
  },
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  dropdownText: {
    fontSize: 14,
    marginRight: 4,
    color: '#333',
  },
});
