import {Alert, Platform} from 'react-native';

export function confirm(title: string, text: string, action: string, run: () => void) {
  if (Platform.OS === 'web') {if (window.confirm(`${title}\n${text}`)) run(); return;}
  Alert.alert(title, text, [{text: 'Cancel', style: 'cancel'}, {text: action, style: 'destructive', onPress: run}]);
}
