import React from 'react';
import { ScrollView } from 'react-native';
import { MoreGroup, MorePage, MoreRow, moreStyles } from '../more/moreLook';

// Lists — quick access to the exportable rosters. The web "Lists" builder makes
// filtered PDFs; on mobile we route to the Students / Teachers screens which
// already support filtering and CSV export.
// Students and Teachers are bottom tabs; Admissions sits under More. Named from
// the drawer so they open from the sidebar's Lists and from More's alike.
const OPTIONS = [
  { title: 'Students List', subtitle: 'Filter by class/section & export CSV', icon: 'people-outline', route: 'PanelHome', params: { screen: 'Students' } },
  { title: 'Teachers List', subtitle: 'Filter staff & export CSV', icon: 'person-outline', route: 'PanelHome', params: { screen: 'Teachers' } },
  { title: 'Admissions List', subtitle: 'Admission enquiries pipeline', icon: 'person-add-outline', route: 'AdminMore', params: { screen: 'AdminAdmissions', initial: false } },
];

const AdminListsScreen = ({ navigation }: any) => (
  <MorePage
    title="Lists"
    onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('PanelHome'))}
  >
    <ScrollView contentContainerStyle={moreStyles.list} showsVerticalScrollIndicator={false}>
      <MoreGroup title="Rosters & exports">
        {OPTIONS.map((o, i) => (
          <MoreRow
            key={o.title}
            icon={o.icon}
            title={o.title}
            body={o.subtitle}
            isLast={i === OPTIONS.length - 1}
            onPress={() => navigation.navigate(o.route, o.params)}
          />
        ))}
      </MoreGroup>
    </ScrollView>
  </MorePage>
);

export default AdminListsScreen;
