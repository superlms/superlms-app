import React from 'react';
import { ScrollView } from 'react-native';
import { MoreGroup, MorePage, MoreRow, moreStyles } from '../more/moreLook';

/**
 * Admin "More" hub — mirrors the web admin More page, drawn like the student
 * app's More: rows with a line between them, the school's pages and then the
 * app's. Items route to their own screens; the info/policy items reuse the
 * shared content screens.
 */
interface MoreItem {
  title: string;
  description: string;
  icon: string;
  route: string;
}

const SCHOOL: MoreItem[] = [
  { title: 'Profile', description: 'Your details and photo', icon: 'person-circle-outline', route: 'AdminProfile' },
  { title: 'Users', description: 'Staff and sub-admin accounts', icon: 'people-outline', route: 'AdminUsers' },
  { title: 'Admissions', description: 'Admission enquiries and pipeline', icon: 'person-add-outline', route: 'AdminAdmissions' },
  { title: 'Lists', description: 'Student and staff lists', icon: 'list-outline', route: 'AdminLists' },
  { title: 'Rules & Regulation', description: 'School rules to follow', icon: 'shield-checkmark-outline', route: 'AdminRules' },
];

const APP: MoreItem[] = [
  { title: 'Contact Admin', description: 'Message the Super Admin', icon: 'chatbubbles-outline', route: 'AdminContactAdmin' },
  { title: 'About App', description: 'App details and version', icon: 'information-circle-outline', route: 'AboutAppMore' },
  { title: 'Rate LMS', description: 'Share your feedback with us', icon: 'star-outline', route: 'AdminRateLms' },
  { title: 'Terms & Conditions', description: 'Terms of our services', icon: 'document-text-outline', route: 'TermsConditionsMore' },
  { title: 'Privacy Policy', description: 'How your data is used', icon: 'lock-closed-outline', route: 'PrivacyPolicyMore' },
  { title: 'Terms of Use', description: 'Rules for using the app', icon: 'reader-outline', route: 'TermsOfUseMore' },
];

const GROUPS = [
  { title: 'School', items: SCHOOL },
  { title: 'App', items: APP },
];

const AdminMoreScreen = ({ navigation }: any) => (
  <MorePage
    title="More"
    onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('PanelHome'))}
  >
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={moreStyles.list}>
      {GROUPS.map(group => (
        <MoreGroup key={group.title} title={group.title}>
          {group.items.map((item, i) => (
            <MoreRow
              key={item.route}
              icon={item.icon}
              title={item.title}
              body={item.description}
              isLast={i === group.items.length - 1}
              onPress={() => navigation.navigate(item.route)}
            />
          ))}
        </MoreGroup>
      ))}
    </ScrollView>
  </MorePage>
);

export default AdminMoreScreen;
