import React, { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { getStoredRole } from '../../api/authApi';
import { MoreGroup, MorePage, MoreRow, moreStyles } from './moreLook';

/**
 * "More" hub, listed as Notifications are: rows straight on the page with a
 * line between them, under small headings — a teacher's Upload Copy first, then
 * the school's own pages, then the app's.
 */

interface MoreItem {
  title: string;
  description: string;
  icon: string;
  route: string;
}

const TEACHER: MoreItem[] = [
  {
    title: 'Upload Copy',
    description: "Students' answer sheets, exam by exam",
    icon: 'document-attach-outline',
    route: 'UploadCopyScreen',
  },
];

const SCHOOL: MoreItem[] = [
  {
    title: 'School Info',
    description: 'Contacts, address and team',
    icon: 'school-outline',
    route: 'SchoolInfoMore',
  },
  {
    title: 'Rules & Regulations',
    description: 'School rules to follow',
    icon: 'shield-checkmark-outline',
    route: 'RulesRegulationsMore',
  },
];

const APP: MoreItem[] = [
  {
    title: 'About App',
    description: 'App details and version',
    icon: 'information-circle-outline',
    route: 'AboutAppMore',
  },
  {
    title: 'Terms & Conditions',
    description: 'Terms of our services',
    icon: 'document-text-outline',
    route: 'TermsConditionsMore',
  },
  {
    title: 'Privacy Policy',
    description: 'How your data is used',
    icon: 'lock-closed-outline',
    route: 'PrivacyPolicyMore',
  },
  {
    title: 'Terms of Use',
    description: 'Rules for using the app',
    icon: 'reader-outline',
    route: 'TermsOfUseMore',
  },
];

const MoreScreen = () => {
  const navigation = useNavigation<any>();
  const [isTeacher, setIsTeacher] = useState(false);

  useEffect(() => {
    let live = true;
    getStoredRole().then(r => {
      if (live) setIsTeacher(r === 'teacher');
    });
    return () => {
      live = false;
    };
  }, []);

  const groups = [
    ...(isTeacher ? [{ title: 'For teachers', items: TEACHER }] : []),
    { title: 'School', items: SCHOOL },
    { title: 'App', items: APP },
  ];

  return (
    <MorePage title="More" onBack={() => navigation.goBack()}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={moreStyles.list}>
        {groups.map(group => (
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
};

export default MoreScreen;
