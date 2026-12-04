import { Alert, Linking, Platform, Share } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export const printService = {
  async printHtml(html: string, title = 'DirectStay Document'): Promise<void> {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const w = window.open('', '_blank', 'width=900,height=700');
      if (w) {
        w.document.write(html);
        w.document.close();
        w.focus();
        w.print();
        return;
      }
      Alert.alert(title, 'Allow popups in browser to print this document.');
      return;
    }
    await Print.printAsync({ html });
  },

  async exportAndSharePdf(html: string, title = 'DirectStay Document'): Promise<void> {
    if (Platform.OS === 'web') {
      await printService.printHtml(html, title);
      return;
    }
    const { uri } = await Print.printToFileAsync({ html });
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: title,
        UTI: 'com.adobe.pdf',
      });
    } else {
      await Share.share({ message: `${title}: ${uri}`, url: uri });
    }
  },

  async sharePdfHtml(html: string, title = 'DirectStay Document'): Promise<void> {
    return printService.exportAndSharePdf(html, title);
  },

  async shareText(message: string, title = 'DirectStay Export'): Promise<void> {
    if (Platform.OS === 'web') {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(message).catch(() => {});
        Alert.alert(title, 'Copied to clipboard!');
        return;
      }
      Alert.alert(title, message.slice(0, 200));
      return;
    }
    await Share.share({ message, title });
  },

  async openWhatsApp(phone?: string, text?: string): Promise<void> {
    const digits = String(phone || '').replace(/\D/g, '');
    const withCc = digits.length === 10 ? `91${digits}` : digits || '917978563771';
    const url = `https://wa.me/${withCc}?text=${encodeURIComponent(text || '')}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported || Platform.OS === 'web') {
        await Linking.openURL(url);
      } else {
        Alert.alert('WhatsApp Unavailable', `Message link: ${url}`);
      }
    } catch {
      Alert.alert('WhatsApp Error', 'Could not launch WhatsApp on this device.');
    }
  },

  async openUpiPay(upiId: string, payeeName: string, amount: number, note: string): Promise<void> {
    const url = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
      payeeName
    )}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;
    try {
      const can = await Linking.canOpenURL(url);
      if (can) {
        await Linking.openURL(url);
      } else {
        Alert.alert('UPI ID', `Pay ₹${amount.toFixed(2)} to UPI ID: ${upiId}`);
      }
    } catch {
      Alert.alert('UPI ID', `Pay ₹${amount.toFixed(2)} to UPI ID: ${upiId}`);
    }
  },
};
